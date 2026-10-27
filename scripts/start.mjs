import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { values } = parseArgs({
  options: {
    port: { type: "string", short: "p", default: process.env.PORT ?? "3000" },
    hostname: { type: "string", short: "H", default: "127.0.0.1" },
  },
});
if (
  !/^\d+$/.test(values.port) ||
  Number(values.port) < 1 ||
  Number(values.port) > 65535
)
  throw new RangeError("Port must be an integer between 1 and 65535.");
process.env.PORT = values.port;
process.env.HOSTNAME = values.hostname;
process.env.NODE_ENV = "production";
await import("./package-runtime.mjs");
await import(pathToFileURL(resolve(".next/standalone/server.js")).href);
