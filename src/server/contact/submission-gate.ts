export interface SubmissionReceipt {
  fingerprint: string;
  expiresAt: number;
  state: "pending" | "accepted" | "uncertain";
}
const WINDOW_MS = 10 * 60_000;
const RECEIPT_TTL_MS = 24 * 60 * 60_000;
const MAX_ENTRIES = 5_000;
export class SubmissionGate {
  private receipts = new Map<string, SubmissionReceipt>();
  private limits = new Map<string, { count: number; expiresAt: number }>();
  private attempts = new Map<string, { count: number; expiresAt: number }>();
  private nextSweep = 0;
  private inFlight = 0;

  lookup(id: string, now: number): SubmissionReceipt | undefined {
    const item = this.receipts.get(id);
    return item && item.expiresAt > now ? item : undefined;
  }
  private sweep(now: number) {
    if (now < this.nextSweep) return;
    for (const [key, value] of this.receipts)
      if (value.expiresAt <= now) this.receipts.delete(key);
    for (const [key, value] of this.limits)
      if (value.expiresAt <= now) this.limits.delete(key);
    for (const [key, value] of this.attempts)
      if (value.expiresAt <= now) this.attempts.delete(key);
    this.nextSweep = now + 60_000;
  }
  allowAttempt(ip: string, now: number): boolean {
    this.sweep(now);
    if (this.attempts.size >= MAX_ENTRIES) return false;
    for (const [key, max] of [
      [`ip:${ip}`, 30],
      ["global", 300],
    ] as const) {
      const item = this.attempts.get(key);
      if (item && item.expiresAt > now && item.count >= max) return false;
    }
    for (const key of [`ip:${ip}`, "global"]) {
      const old = this.attempts.get(key);
      this.attempts.set(
        key,
        old && old.expiresAt > now
          ? { ...old, count: old.count + 1 }
          : { count: 1, expiresAt: now + 60_000 },
      );
    }
    return true;
  }
  allow(ip: string, now: number): boolean {
    this.sweep(now);
    if (
      this.inFlight >= 3 ||
      this.limits.size >= MAX_ENTRIES ||
      this.receipts.size >= MAX_ENTRIES
    )
      return false;
    for (const [key, max] of [
      [`ip:${ip}`, 5],
      ["global", 30],
    ] as const) {
      const item = this.limits.get(key);
      if (item && item.expiresAt > now && item.count >= max) return false;
    }
    for (const key of [`ip:${ip}`, "global"]) {
      const old = this.limits.get(key);
      this.limits.set(
        key,
        old && old.expiresAt > now
          ? { ...old, count: old.count + 1 }
          : { count: 1, expiresAt: now + WINDOW_MS },
      );
    }
    return true;
  }
  begin(id: string, fingerprint: string, now: number) {
    this.receipts.set(id, {
      fingerprint,
      expiresAt: now + RECEIPT_TTL_MS,
      state: "pending",
    });
    this.inFlight += 1;
  }
  finish(id: string, accepted: boolean) {
    const item = this.receipts.get(id);
    if (item) item.state = accepted ? "accepted" : "uncertain";
    this.inFlight = Math.max(0, this.inFlight - 1);
  }
}
