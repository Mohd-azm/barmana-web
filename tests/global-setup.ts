import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
export default async function setup() {
  await mkdir(".cache/test-harness", { recursive: true });
  await build({
    entryPoints: ["tests/components/harness.tsx"],
    outfile: ".cache/test-harness/components.js",
    bundle: true,
    format: "iife",
    platform: "browser",
    define: { "process.env": JSON.stringify({ NODE_ENV: "production" }) },
  });
}
