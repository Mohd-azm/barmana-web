import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import {
  createContactHandler,
  contactClientKey,
} from "../../src/server/contact/handler";
import { renderContactEmail } from "../../src/server/contact/email-template";
import { portfolio } from "../../src/content/portfolio";

const now = 1_800_000_000_000;
function payload(overrides: Record<string, unknown> = {}) {
  return {
    name: "کاربر آزمایشی",
    phone: "۰۹۱۲۳۴۵۶۷۸۹",
    email: "test@example.com",
    service: "website",
    message: "درخواست بررسی پروژه نرم‌افزاری برای کسب‌وکار",
    kind: "project",
    sourcePath: "/services/website",
    website: "",
    requestId: randomUUID(),
    ...overrides,
  };
}
function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://bog.co.ir/api/contact", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      origin: "https://bog.co.ir",
      "x-forwarded-for": "192.0.2.1",
      ...headers,
    },
  });
}
function handler(
  send: Parameters<typeof createContactHandler>[0]["send"] = async () => {},
  configured = true,
) {
  return createContactHandler({
    send,
    configured: () => configured,
    origin: () => "https://bog.co.ir",
    now: () => now,
  });
}

test("contact: server validates, normalizes Persian digits and sends only once for the same request", async () => {
  const sent: unknown[] = [];
  const post = handler(async (message) => {
    sent.push(message);
  });
  const data = payload();
  const first = await post(request(data));
  assert.equal(first.status, 202);
  assert.equal(first.headers.get("cache-control"), "no-store");
  assert.deepEqual(await first.json(), {
    requestId: data.requestId,
    status: "accepted",
  });
  assert.equal(
    (sent[0] as { values: { phone: string } }).values.phone,
    "09123456789",
  );
  assert.equal((await post(request(data))).status, 202);
  assert.equal(sent.length, 1);
  assert.equal(
    (
      await post(
        request({ ...data, message: "متن درخواست تغییر داده شده است" }),
      )
    ).status,
    409,
  );
});

test("contact: duplicate concurrent submission cannot create a second email", async () => {
  let release!: () => void;
  let calls = 0;
  const post = handler(async () => {
    calls++;
    await new Promise<void>((resolve) => {
      release = resolve;
    });
  });
  const data = payload();
  const first = post(request(data));
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal((await post(request(data))).status, 409);
  release();
  assert.equal((await first).status, 202);
  assert.equal(calls, 1);
});

test("contact: missing mail configuration returns a real unavailable state without sending", async () => {
  let calls = 0;
  const result = await handler(async () => {
    calls++;
  }, false)(request(payload()));
  assert.equal(result.status, 503);
  assert.equal((await result.json()).code, "unavailable");
  assert.equal(calls, 0);
});

test("contact: delivery errors never become success or trigger an automatic duplicate", async () => {
  let calls = 0;
  const originalError = console.error;
  const logged: unknown[][] = [];
  console.error = (...values) => {
    logged.push(values);
  };
  try {
    const post = handler(async () => {
      calls++;
      throw new Error("private SMTP diagnostic");
    });
    const data = payload();
    const response = await post(request(data));
    assert.equal(response.status, 503);
    assert.doesNotMatch(JSON.stringify(await response.json()), /private SMTP/);
    assert.equal((await post(request(data))).status, 409);
    assert.equal(calls, 1);
    assert.doesNotMatch(
      JSON.stringify(logged),
      /test@example|کاربر|0912|private SMTP/,
    );
  } finally {
    console.error = originalError;
  }
});

test("contact: origins, content types, malformed JSON and oversized bodies are rejected", async () => {
  let calls = 0;
  const post = handler(async () => {
    calls++;
  });
  assert.equal(
    (await post(request(payload(), { origin: "https://attacker.example" })))
      .status,
    403,
  );
  assert.equal(
    (await post(request(payload(), { "sec-fetch-site": "cross-site" }))).status,
    403,
  );
  assert.equal(
    (await post(request(payload(), { "content-type": "text/plain" }))).status,
    415,
  );
  assert.equal((await post(request("{"))).status, 400);
  assert.equal(
    (await post(request("x".repeat(13_000), { "content-length": "13000" })))
      .status,
    413,
  );
  assert.equal((await post(request("x".repeat(13_000)))).status, 400);
  assert.equal(calls, 0);
});

test("contact: honeypots, forged headers, unknown fields and invalid form values never reach mail", async () => {
  let calls = 0;
  const post = handler(async () => {
    calls++;
  });
  const bad = [
    { website: "spam.example" },
    { kind: "admin" },
    { requestId: "not-a-uuid" },
    { to: "someone@example.com" },
    { attachments: [] },
    { sourcePath: "//attacker.example" },
    { name: "name\r\nBcc:someone@example.com" },
    { email: "test@example.com\r\nBcc:x@y.z" },
    { service: "unpublished-service" },
    { phone: "12" },
    { message: "x".repeat(2001) },
  ];
  for (const fields of bad) {
    const result = await post(request(payload(fields)));
    assert.ok([400, 422].includes(result.status), JSON.stringify(fields));
  }
  assert.equal(calls, 0);
});

test("contact: contact topics are validated independently from service IDs", async () => {
  const post = handler();
  assert.equal(
    (await post(request(payload({ kind: "contact", service: "consultation" }))))
      .status,
    202,
  );
  assert.equal(
    (await post(request(payload({ kind: "contact", service: "" })))).status,
    422,
  );
  assert.equal(
    (await post(request(payload({ kind: "consultation", service: "ai" }))))
      .status,
    202,
  );
});

test("contact: the final proxy peer is used and forged forwarded prefixes cannot evade throttling", async () => {
  assert.equal(
    contactClientKey(
      request(payload(), { "x-forwarded-for": "203.0.113.10, 192.0.2.1" }),
    ),
    contactClientKey(request(payload())),
  );
  const post = handler();
  for (let i = 0; i < 5; i++)
    assert.equal((await post(request(payload()))).status, 202);
  const limited = await post(
    request(payload(), { "x-forwarded-for": "203.0.113.22, 192.0.2.1" }),
  );
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "600");
});

test("contact: HTML emails use a readable RTL table and escape all visitor-controlled text", () => {
  const values = payload({
    name: '<img src=x onerror="alert(1)">',
    message: "<script>alert(1)</script>\nخط دوم",
  });
  const mail = renderContactEmail({
    values: {
      name: values.name as string,
      phone: "09123456789",
      email: "test@example.com",
      service: "website",
      message: values.message as string,
    },
    kind: "project",
    sourcePath: "/services",
    requestId: values.requestId as string,
  });
  assert.match(mail.html, /dir="rtl"/);
  assert.match(mail.html, /<table aria-label="اطلاعات درخواست"/);
  assert.match(mail.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;<br>/);
  assert.doesNotMatch(mail.html, /<script|<img src=x|onerror="alert/);
  assert.match(mail.text, /test@example.com/);
  assert.doesNotMatch(mail.subject, /<img|alert/);
});

test("portfolio: every published record has a distinct disclosed cover or real screenshot and responsive variants", async () => {
  assert.equal(
    new Set(portfolio.map((project) => project.image)).size,
    portfolio.length,
  );
  for (const project of portfolio) {
    assert.match(
      project.imageAlt,
      project.coverKind === "screenshot" ? /نمای واقعی/ : /مفهومی/,
    );
    for (const width of [640, 960, 1280]) {
      const path = `public${project.image.slice(0, -5)}${width === 1280 ? "" : `-${width}`}.webp`;
      const bytes = readFileSync(path);
      const image = await sharp(bytes).metadata();
      assert.equal(image.format, "webp");
      assert.equal(image.width, width);
      assert.equal(image.height, Math.round((width * 828) / 1280));
      assert.ok(bytes.length > 10_000);
    }
  }
});
