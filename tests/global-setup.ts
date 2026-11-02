import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
export default async function setup() {
  await mkdir(".cache/test-harness", { recursive: true });
  // Isolate esbuild from Playwright's loader: its in-process worker handshake
  // can stall on Windows even with buildSync. The CLI exits after this bundle.
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/esbuild/bin/esbuild"),
      "tests/components/harness.tsx",
      "--outfile=.cache/test-harness/components.js",
      "--bundle",
      "--format=iife",
      "--platform=browser",
      `--define:process.env=${JSON.stringify({ NODE_ENV: "production" })}`,
      "--log-level=warning",
    ],
    { cwd: process.cwd(), timeout: 60_000, stdio: "pipe" },
  );
}
