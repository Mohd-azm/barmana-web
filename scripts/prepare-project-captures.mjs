import sharp from "sharp";
import { mkdir } from "node:fs/promises";
// Originals are reviewed screenshots of the public websites, supplied as portfolio URLs by the company.
await mkdir("public/images/project-captures", { recursive: true });
for (const id of ["kth", "lalezar"]) {
  for (const width of [640, 960, 1280]) {
    const suffix = width === 1280 ? "" : `-${width}`;
    await sharp(`assets/sources/projects/${id}.png`)
      .resize(width, Math.round((width * 828) / 1280), { fit: "cover" })
      .webp({ quality: 88 })
      .toFile(`public/images/project-captures/${id}${suffix}.webp`);
  }
}
