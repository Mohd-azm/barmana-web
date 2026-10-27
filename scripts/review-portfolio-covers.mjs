import { readFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const manifest = JSON.parse(
  await readFile("docs/assets/portfolio-image-prompts.json", "utf8"),
);
await mkdir("docs/screenshots/portfolio-covers", { recursive: true });
for (let offset = 0; offset < manifest.assets.length; offset += 12) {
  const assets = manifest.assets.slice(offset, offset + 12);
  const tiles = await Promise.all(
    assets.map(async (asset, index) => {
      const preview = await sharp(`public${asset.image}`)
        .resize(320, 207)
        .png()
        .toBuffer();
      const label = Buffer.from(
        `<svg width="320" height="28"><rect width="320" height="28" fill="#061B30"/><text x="10" y="18" fill="white" font-family="Arial" font-size="12">${asset.id}</text></svg>`,
      );
      return [
        {
          input: preview,
          top: Math.floor(index / 3) * 235,
          left: (index % 3) * 320,
        },
        {
          input: label,
          top: Math.floor(index / 3) * 235 + 207,
          left: (index % 3) * 320,
        },
      ];
    }),
  );
  await sharp({
    create: {
      width: 960,
      height: Math.ceil(assets.length / 3) * 235,
      channels: 3,
      background: "#F9FBFD",
    },
  })
    .composite(tiles.flat())
    .png()
    .toFile(
      `docs/screenshots/portfolio-covers/sheet-${Math.floor(offset / 12) + 1}.png`,
    );
}
console.log("Three portfolio review sheets saved.");
