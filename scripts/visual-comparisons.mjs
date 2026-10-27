import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
const routes = ["services", "portfolio", "about", "blog", "contact"];
await mkdir("docs/screenshots/comparisons", { recursive: true });
const manifest = [];
for (const [index, route] of routes.entries()) {
  const reference = `Barmana-UIUX-References/0${index + 1}-${route}.png`;
  const output = `docs/screenshots/pages/${route}-1440.png`;
  const [refMeta, outMeta] = await Promise.all([
    sharp(reference).metadata(),
    sharp(output).metadata(),
  ]);
  const [left, right] = await Promise.all([
    sharp(reference)
      .resize({ width: 480 })
      .png()
      .toBuffer({ resolveWithObject: true }),
    sharp(output)
      .resize({ width: 480 })
      .png()
      .toBuffer({ resolveWithObject: true }),
  ]);
  const result = `docs/screenshots/comparisons/${route}-comparison.webp`;
  await sharp({
    create: {
      width: 984,
      height: Math.max(left.info.height, right.info.height),
      channels: 3,
      background: "#F2F6FB",
    },
  })
    .composite([
      { input: left.data, left: 0, top: 0 },
      { input: right.data, left: 504, top: 0 },
    ])
    .webp({ quality: 88 })
    .toFile(result);
  manifest.push({
    route: `/${route}`,
    reference,
    referenceDimensions: [refMeta.width, refMeta.height],
    output,
    outputDimensions: [outMeta.width, outMeta.height],
    comparison: result,
    left: "reference",
    right: "implementation",
  });
}
await writeFile(
  "docs/reports/pages-visual-manifest.json",
  JSON.stringify(manifest, null, 2),
);
console.log("Saved five reference/output comparisons.");
