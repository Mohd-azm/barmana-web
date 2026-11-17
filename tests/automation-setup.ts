import { randomBytes } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import sharp from "sharp";
import { database, closeDatabase } from "../src/server/cms/database";
import { createAdministrator } from "../src/server/cms/credentials";
import { saveArticle, saveTaxonomy } from "../src/server/cms/articles";
import { uploadMedia, updateMedia } from "../src/server/cms/media";
import { emptySeo } from "../src/lib/cms/types";
import { parseTopics } from "../src/lib/content-automation/topics";
import { importTopics } from "../src/server/content-automation/store";
export default async function setup() {
  const directory = process.env.AUTOMATION_TEST_DATA_DIR!;
  if (
    !resolve(directory).startsWith(resolve(".cache") + sep + "automation-e2e-")
  )
    throw new Error(
      "Automation acceptance requires an isolated private directory",
    );
  await mkdir(directory, { recursive: true });
  process.env.CMS_DATA_DIR = directory;
  const password = randomBytes(30).toString("base64url");
  process.env.AUTOMATION_TEST_PASSWORD = password;
  const user = await createAdministrator(
    "content-test-admin",
    "مدیر آزمون محتوا",
    password,
  );
  database()
    .prepare("UPDATE users SET must_change_password=0 WHERE id=?")
    .run(user);
  const category = saveTaxonomy({
      kind: "category",
      name: "دسته مخصوص آزمون محلی",
    }),
    image = await uploadMedia(
      await sharp({
        create: {
          width: 1280,
          height: 720,
          channels: 3,
          background: "#052847",
        },
      })
        .webp()
        .toBuffer(),
    );
  updateMedia(image.id, {
    alt: "Illustration used only for local acceptance tests",
    title: "Local acceptance fixture",
    caption: "Test only, never production",
  });
  for (const language of ["fa", "en"] as const)
    saveArticle(
      {
        title:
          language === "fa"
            ? "مقاله آزمایشی فرم فارسی"
            : "English lead form acceptance article",
        slug:
          language === "fa"
            ? "مقاله-آزمایشی-فرم-فارسی"
            : "english-lead-form-acceptance-article",
        language,
        excerpt:
          language === "fa"
            ? "این محتوای آزمایشی فقط در پایگاه داده خصوصی توسعه برای بررسی فرم و پنل ایجاد شده است."
            : "This isolated acceptance article is test content for the local database and is never published to production.",
        document: {
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 2 },
              content: [
                {
                  type: "text",
                  text:
                    language === "fa"
                      ? "بررسی ثبت امن درخواست"
                      : "Testing secure request capture",
                },
              ],
            },
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text:
                    language === "fa"
                      ? "این مقاله برای بررسی عملی ثبت درخواست، رضایت کاربر و نمایش امن اطلاعات در پنل مدیریت ساخته شده است. نمونه‌های آن، اطلاعات مشتری واقعی نیستند."
                      : "This article checks real database persistence, consent, source attribution and protected administrative access using an isolated acceptance environment. It is not a real customer case study.",
                },
              ],
            },
          ],
        },
        featuredMediaId: image.id,
        categoryId: category.id,
        tagIds: [],
        authorId: user,
        seo: emptySeo,
        intent: "publish",
      },
      user,
    );
  importTopics(
    parseTopics(
      await readFile("assets/content/owner-topics-20261117.txt", "utf8"),
      "txt",
    ),
  );
  closeDatabase();
}
