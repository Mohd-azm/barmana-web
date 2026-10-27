import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const pages = [
  ["home", "00-home.png"],
  ["services", "01-services.png"],
  ["portfolio", "02-portfolio.png"],
  ["about", "03-about.png"],
  ["blog", "04-blog.png"],
  ["contact", "05-contact.png"],
];
await mkdir("docs/screenshots/resume/comparisons", { recursive: true });
const evidence = [];
for (const [route, referenceName] of pages) {
  const reference = `Barmana-UIUX-References/${referenceName}`;
  const desktop = `docs/screenshots/resume/${route}-1440.png`;
  const mobile = `docs/screenshots/resume/${route}-375.png`;
  const [left, right] = await Promise.all([
    sharp(reference)
      .resize({ width: 480 })
      .toBuffer({ resolveWithObject: true }),
    sharp(desktop).resize({ width: 480 }).toBuffer({ resolveWithObject: true }),
  ]);
  const comparison = `docs/screenshots/resume/comparisons/${route}-comparison.webp`;
  await sharp({
    create: {
      width: 984,
      height: Math.max(left.info.height, right.info.height),
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite([
      { input: left.data, left: 0, top: 0 },
      { input: right.data, left: 504, top: 0 },
    ])
    .webp({ quality: 88 })
    .toFile(comparison);
  const dimensions = await sharp(desktop).metadata();
  evidence.push({
    route,
    reference,
    desktop,
    mobile,
    comparison,
    dimensions: { width: dimensions.width, height: dimensions.height },
    referenceSide: "left",
    implementationSide: "right",
  });
}
await writeFile(
  "docs/reports/resume-visual-manifest.json",
  JSON.stringify(evidence, null, 2),
);
console.log(
  "Six full-page comparisons saved; reference on the left, implementation on the right.",
);
