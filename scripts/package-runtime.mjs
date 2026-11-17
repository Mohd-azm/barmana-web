import { cp, mkdir, readFile, writeFile, realpath } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const workspace = await realpath(process.cwd());
const runtime = await realpath(resolve(workspace, ".next/standalone"));
if (!runtime.startsWith(`${workspace}${sep}`))
  throw new Error("Runtime output must remain inside the workspace.");
await readFile(resolve(runtime, "server.js"));
await cp(resolve(workspace, "public"), resolve(runtime, "public"), {
  recursive: true,
});
await cp(resolve(workspace, ".next/static"), resolve(runtime, ".next/static"), {
  recursive: true,
});
// Native image libraries load adjacent DLL/SO files dynamically; tracing the .node
// entry alone is insufficient on Windows and some Linux distributions.
await cp(
  resolve(workspace, "node_modules/@img"),
  resolve(runtime, "node_modules/@img"),
  // A fresh build creates a fresh standalone tree. On subsequent starts do not
  // overwrite an already loaded DLL when another local verification server runs.
  { recursive: true, force: false },
);
// Next may inline Nodemailer into its web bundle. The separately bundled worker
// requires the real package, so include it explicitly in the standalone artifact.
await cp(
  resolve(workspace, "node_modules/nodemailer"),
  resolve(runtime, "node_modules/nodemailer"),
  { recursive: true, force: false },
);
const runtimeRequire = createRequire(resolve(runtime, "server.js"));
for (const name of ["nodemailer", "sharp", "@node-rs/argon2"]) {
  const dependency = await realpath(runtimeRequire.resolve(name));
  if (!dependency.startsWith(runtime + sep))
    throw new Error(
      `Standalone dependency ${name} resolved outside the runtime artifact.`,
    );
}
await mkdir(resolve(runtime, ".next/cache"), { recursive: true });
let commit = null;
try {
  commit = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
} catch {
  /* An initial uncommitted build has no commit identifier. */
}
const manifest = {
  application: "barmana-web",
  domain: "bog.co.ir",
  platform: process.platform,
  architecture: process.arch,
  node: process.version,
  commit,
  linuxArtifact: process.platform === "linux",
  note:
    process.platform === "linux"
      ? "Built natively on Linux."
      : "Local verification only. Rebuild on Linux; do not deploy this Windows runtime to Linux.",
};
await writeFile(
  resolve(runtime, "release-manifest.json"),
  JSON.stringify(manifest, null, 2),
);
console.log(JSON.stringify({ runtime, ...manifest }, null, 2));
