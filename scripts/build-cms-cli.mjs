import { build } from "esbuild";
await build({
  entryPoints: ["scripts/cms.ts"],
  outfile: ".next/standalone/cms.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  packages: "external",
  tsconfig: "tsconfig.json",
  logLevel: "warning",
});
