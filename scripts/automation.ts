import { readFileSync } from "node:fs";
import { closeDatabase, database } from "../src/server/cms/database";
import { parseTopics } from "../src/lib/content-automation/topics";
import {
  importTopics,
  queueSnapshot,
} from "../src/server/content-automation/store";
import {
  runWorkers,
  runWorkerTick,
  workerHealth,
} from "../src/server/content-automation/worker";
import { providerState } from "../src/server/content-automation/provider";
async function main() {
  const [command, file, format = "txt"] = process.argv.slice(2);
  if (command === "worker") {
    const abort = new AbortController();
    process.once("SIGTERM", () => abort.abort());
    process.once("SIGINT", () => abort.abort());
    database();
    await runWorkers(abort.signal);
  } else if (command === "tick") {
    const role = file || "scheduler";
    if (!["scheduler", "generator", "maintenance", "news"].includes(role))
      throw new Error("Invalid worker role");
    console.log(
      JSON.stringify(
        await runWorkerTick(
          role as "scheduler" | "generator" | "maintenance" | "news",
        ),
      ),
    );
  } else if (command === "import") {
    if (!file || !["txt", "csv", "json"].includes(format))
      throw new Error("Usage: automation import /private/topics.txt txt");
    const text = readFileSync(file, "utf8");
    console.log(
      JSON.stringify(
        importTopics(parseTopics(text, format as "txt" | "csv" | "json")),
      ),
    );
  } else if (command === "status") {
    const snapshot = queueSnapshot();
    console.log(
      JSON.stringify({
        campaigns: snapshot.campaigns,
        topics: snapshot.topics.length,
        jobs: snapshot.jobs.length,
        provider: providerState(),
        worker: workerHealth(),
      }),
    );
  } else
    throw new Error(
      "Usage: automation worker | tick scheduler|generator|maintenance | import filename txt|csv|json | status",
    );
  closeDatabase();
}
main().catch(() => {
  console.error(
    "Automation operation failed; no credentials or personal data were logged.",
  );
  closeDatabase();
  process.exitCode = 1;
});
