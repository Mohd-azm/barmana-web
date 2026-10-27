"use client";
import { useSyncExternalStore } from "react";
const subscribe = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

// Native form controls stay disabled until their client-side privacy/validation handlers are ready.
export function useHydrated() {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}
