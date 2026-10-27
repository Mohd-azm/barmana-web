import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { companyProfile, companyContact } from "../src/content/company-profile";
import { portfolioDomains } from "../src/content/portfolio";

async function generateBrandAssets() {
  await mkdir("public/brand", { recursive: true });
  const source = await readFile("assets/sources/Barmana.jpeg");
  await writeFile("public/brand/barmana-official.jpeg", source);
  for (const width of [128, 256]) {
    await sharp(source)
      .resize(width, width)
      .webp({ quality: 96 })
      .toFile(`public/brand/barmana-official-${width}.webp`);
  }
  for (const width of [32, 192, 512]) {
    await sharp(source)
      .resize(width, width)
      .png()
      .toFile(`public/brand/icon-${width}.png`);
  }
  await sharp(source)
    .resize(180, 180)
    .png()
    .toFile("public/brand/apple-touch-icon.png");
  const png = await readFile("public/brand/icon-32.png");
  const ico = Buffer.alloc(22);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(1, 4);
  ico[6] = 32;
  ico[7] = 32;
  ico.writeUInt16LE(1, 10);
  ico.writeUInt16LE(32, 12);
  ico.writeUInt32LE(png.length, 14);
  ico.writeUInt32LE(22, 18);
  await writeFile("public/favicon.ico", Buffer.concat([ico, png]));
  // Keep the existing asset URL compatible, without retaining its reconstructed symbol.
  await writeFile(
    "public/brand/barmana-mark.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><image href="data:image/jpeg;base64,${source.toString("base64")}" width="1024" height="1024"/></svg>`,
  );

  const tokens = await readFile("src/styles/tokens.css", "utf8");
  const color = (name: string) => {
    const value = tokens.match(
      new RegExp(`--color-${name}:\\s*(#[a-f0-9]+);`, "i"),
    )?.[1];
    if (!value) throw new Error(`Missing design token: ${name}`);
    return value;
  };
  const symbols = [
    '<rect x="308" y="158" width="204" height="158" rx="24"/><path d="M345 218h130m-130 36h80m-15 62v36m-54 0h108"/>',
    '<path d="m410 137 45 81 90 17-63 66 10 92-82-39-82 39 10-92-63-66 90-17Z"/><circle cx="410" cy="265" r="35"/>',
    '<rect x="273" y="161" width="274" height="195" rx="24"/><path d="M273 209h274m-232-24h2m19 0h2m19 0h2m-24 66h160m-160 36h100m-100 34h140"/>',
    '<path d="M330 141h114l54 54v190H330Zm114 0v54h54m-129 51h90m-90 40h90m-90 40h56"/>',
    '<path d="M291 361V202h238v159m-198-96h40m38 0h80m-158 43h40m38 0h80m-198 53h238M370 202v-55h80v55"/>',
    '<path d="M324 197a65 65 0 0 1 122-31 80 80 0 1 50 151H325a60 60 0 0 1-1-120Zm86 40v105m-36-35 36 35 36-35"/>',
    '<circle cx="410" cy="250" r="102"/><path d="m363 249 33 33 68-70m-54 140v43m-47 0h94"/>',
  ];
  for (const [index, domain] of portfolioDomains.entries()) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="530" viewBox="0 0 820 530"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${color("header")}"/><stop offset="1" stop-color="${color("navy")}"/></linearGradient></defs><rect width="820" height="530" fill="url(#bg)"/><g fill="none" stroke="${color("brand")}" opacity=".08"><circle cx="410" cy="265" r="210"/><circle cx="410" cy="265" r="245"/><path d="M0 90h820M0 440h820M170 0v530M650 0v530"/></g><g fill="none" stroke="${color("brand")}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${symbols[index]}</g><circle cx="668" cy="141" r="8" fill="${color("brand")}" opacity=".45"/><circle cx="183" cy="379" r="5" fill="${color("brand")}" opacity=".35"/></svg>`;
    await sharp(Buffer.from(svg))
      .webp({ quality: 88 })
      .toFile(`public/images/portfolio-cover-${domain.id}.webp`);
  }

  const font = await readFile(
    "public/fonts/vazirmatn-arabic-wght-normal.woff2",
  );
  const latinFont = await readFile(
    "public/fonts/vazirmatn-latin-wght-normal.woff2",
  );
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    await page.setContent(
      `<html lang="fa" dir="rtl"><head><style>${tokens.replace(/^@theme[\s\S]*/, "")}@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,${font.toString("base64")})}@font-face{font-family:VazirmatnLatin;src:url(data:font/woff2;base64,${latinFont.toString("base64")})}*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:var(--color-navy);color:var(--color-on-dark);font-family:Vazirmatn,VazirmatnLatin,sans-serif;display:flex;align-items:center;gap:72px;padding:90px}img{width:270px;height:270px;object-fit:contain;border-radius:24px}h1{font-size:68px;margin:0 0 20px}p{font-size:30px;line-height:1.9;color:var(--color-brand);margin:0}small{font-size:24px;color:var(--color-muted-on-dark);display:block;margin-top:24px}</style></head><body><img alt="" src="data:image/jpeg;base64,${source.toString("base64")}"><div><h1>${companyProfile.tradeName}</h1><p>${companyProfile.tagline}</p><small dir="ltr">${new URL(companyContact.website).hostname}</small></div></body></html>`,
    );
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator("img")
      .evaluate((image) => (image as HTMLImageElement).decode());
    await page.screenshot({ path: "public/brand/barmana-open-graph.png" });
  } finally {
    await browser.close();
  }
  await mkdir("docs/reports", { recursive: true });
  const pdf = await readFile(
    "assets/sources/Barmana-Company-Profile-EN-With-Contacts.pdf",
  );
  await writeFile(
    "docs/reports/resume-source-assets.json",
    JSON.stringify(
      {
        profile: {
          file: "assets/sources/Barmana-Company-Profile-EN-With-Contacts.pdf",
          bytes: pdf.length,
          sha256: createHash("sha256").update(pdf).digest("hex"),
          pages: 17,
        },
        logo: {
          file: "assets/sources/Barmana.jpeg",
          bytes: source.length,
          sha256: createHash("sha256").update(source).digest("hex"),
          width: 1024,
          height: 1024,
          transforms:
            "Uniform resizing and format conversion only; original background, colors, aspect ratio and complete symbol retained.",
        },
      },
      null,
      2,
    ),
  );
  console.log(
    "Official logo, icons, Open Graph image and seven disclosed abstract project covers generated.",
  );
}
generateBrandAssets().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
