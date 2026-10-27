import { buildSync } from "esbuild";
import { mkdir } from "node:fs/promises";
export default async function setup() {
  await mkdir(".cache/test-harness", { recursive: true });
  // This one-off fixture bundle has no async plugins. A synchronous build avoids
  // the async service handshake hanging inside Playwright's setup loader on Windows.
  buildSync({
    entryPoints: ["tests/components/harness.tsx"],
    outfile: ".cache/test-harness/components.js",
    bundle: true,
    format: "iife",
    platform: "browser",
    define: { "process.env": JSON.stringify({ NODE_ENV: "production" }) },
  });
}
