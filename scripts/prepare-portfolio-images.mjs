import { readFile, mkdir, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import sharp from "sharp";

const manifestPath = process.argv[2];
if (!manifestPath) throw new Error("Pass the generated image manifest path.");
const entries = JSON.parse(await readFile(resolve(manifestPath), "utf8"));
const target = resolve("public/images/projects");
await mkdir(target, { recursive: true });
if (
  entries.length !== 32 ||
  new Set(entries.map((item) => item.id)).size !== 32
)
  throw new Error(
    "Expected one distinct generated cover for each of the 32 portfolio records.",
  );
const assets = [];
for (const item of entries) {
  if (!/^[a-z0-9-]+$/.test(item.id))
    throw new Error("Invalid portfolio asset identifier.");
  const source = sharp(await readFile(item.path));
  const metadata = await source.metadata();
  if (metadata.width < 1280 || metadata.height < 828)
    throw new Error(`Source resolution is too small: ${item.id}`);
  for (const width of [640, 960, 1280]) {
    const path = resolve(
      target,
      `${item.id}${width === 1280 ? "" : `-${width}`}.webp`,
    );
    await source
      .clone()
      .resize(width, Math.round((width * 828) / 1280), {
        fit: "cover",
        position: "attention",
      })
      .webp({ quality: 88, effort: 5 })
      .toFile(path);
  }
  assets.push({
    id: item.id,
    sourceFile: basename(item.path),
    image: `/images/projects/${item.id}.webp`,
    width: 1280,
    height: 828,
    derivatives: [640, 960, 1280],
    method: "Built-in image_gen",
    kind: "conceptual-photo",
    prompt: item.prompt,
  });
}
await mkdir("docs/assets", { recursive: true });
await writeFile(
  "docs/assets/portfolio-image-prompts.json",
  JSON.stringify(
    {
      note: "Photorealistic conceptual covers, not original product screenshots.",
      assets,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify({
    prepared: assets.length,
    format: "WebP",
    variantsPerProject: 3,
    width: 1280,
    height: 828,
  }),
);
