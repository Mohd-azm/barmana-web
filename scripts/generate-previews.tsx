import { chromium } from "@playwright/test";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { InterfacePreview } from "../src/components/home/interface-preview";
import { HeroIllustration } from "../src/components/home/hero-illustration";
import { interfacePreviews } from "../src/content/site";
import { brandAssets } from "../src/content/company-profile";

// Rasterize our own editable interface illustrations; no client project data is used.
async function generatePreviews() {
  const tokens = await readFile("src/styles/tokens.css", "utf8");
  const styles = await readFile("src/app/globals.css", "utf8");
  const previewStyles = await readFile(
    "src/styles/interface-previews.css",
    "utf8",
  );
  const font = await readFile(
    "public/fonts/vazirmatn-arabic-wght-normal.woff2",
  );
  const heroStyles = await readFile("src/styles/hero-illustration.css", "utf8");
  const mark = await readFile(`public${brandAssets.mark}`);
  const markup = renderToStaticMarkup(
    <>
      {interfacePreviews.map((preview) => (
        <div
          key={preview.id}
          className="preview-export"
          id={`export-${preview.id}`}
        >
          <InterfacePreview kind={preview.id} />
        </div>
      ))}
    </>,
  );
  const css = `${tokens}\n${styles}\n${previewStyles}\n${heroStyles}`.replace(
    /^@import[^;]+;/gm,
    "",
  );
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    await page.setContent(
      `<html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>${css}\n@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,${font.toString("base64")}) format('woff2');font-weight:100 900;font-display:block}:root{--font-vazirmatn:Vazirmatn;--font-vazirmatn-latin:Vazirmatn}.preview-export{position:relative;width:410px;height:265px;overflow:hidden}</style></head><body>${markup}</body></html>`,
    );
    await page.evaluate(() => document.fonts.ready);
    for (const preview of interfacePreviews) {
      const png = await page
        .locator(`#export-${preview.id}`)
        .screenshot({ animations: "disabled" });
      const webp = await sharp(png).webp({ quality: 88 }).toBuffer();
      const path = `public/images/capability-${preview.id}.webp`;
      await writeFile(path, webp);
      console.log(`${path}: ${webp.byteLength} bytes`);
    }
    const heroMarkup = renderToStaticMarkup(
      <div className="hero-export">
        <HeroIllustration />
      </div>,
    )
      .replaceAll(
        `src="${brandAssets.mark}"`,
        `src="data:image/webp;base64,${mark.toString("base64")}"`,
      )
      .replace(/ srcSet="[^"]*"/g, "")
      .replace(/ srcset="[^"]*"/g, "");
    await page.setContent(
      `<html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>${css}\n@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,${font.toString("base64")}) format('woff2');font-weight:100 900;font-display:block}:root{--font-vazirmatn:Vazirmatn;--font-vazirmatn-latin:Vazirmatn}body{background:transparent}.hero-export,.hero-export .hero-devices{position:relative;width:700px;height:470px;overflow:hidden;--device-scale:1}.hero-export .hero-devices__scene{top:10px;left:25px;transform:none}.hero-export figcaption{visibility:hidden}</style></head><body>${heroMarkup}</body></html>`,
    );
    await page.evaluate(() => document.fonts.ready);
    const heroPng = await page
      .locator(".hero-export")
      .screenshot({ omitBackground: true, animations: "disabled" });
    await sharp(heroPng)
      .webp({ quality: 90 })
      .toFile("public/images/hero-devices.webp");
    console.log("public/images/hero-devices.webp");
    for (const width of [350, 700, 1050, 1400]) {
      await sharp(heroPng)
        .resize(width)
        .webp({ quality: 84 })
        .toFile(`public/images/hero-devices-${width}.webp`);
    }
  } finally {
    await browser.close();
  }
}

generatePreviews().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
