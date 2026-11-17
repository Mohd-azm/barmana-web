import { queueSnapshot } from "./store";
import { providerState } from "./provider";
import { workerHealth } from "./worker";
import { searchConsoleState } from "./search-console";
export function automationDashboard() {
  return {
    ...queueSnapshot(),
    provider: providerState(),
    worker: workerHealth(),
    searchConsole: searchConsoleState(),
  };
}
export type AutomationDashboard = ReturnType<typeof automationDashboard>;
