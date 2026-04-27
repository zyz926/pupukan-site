import { afterEach } from "vitest";

afterEach(() => {
  if (
    typeof globalThis.localStorage !== "undefined" &&
    typeof globalThis.localStorage.clear === "function"
  ) {
    globalThis.localStorage.clear();
  }
});
