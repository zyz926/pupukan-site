type MonitorLevel = "info" | "warn" | "error";

type MonitorPayload = {
  event: string;
  level?: MonitorLevel;
  message?: string;
  tags?: Record<string, string | number | boolean | null | undefined>;
  extra?: Record<string, unknown>;
};

function toLogLevel(level: MonitorLevel) {
  if (level === "warn") return console.warn;
  if (level === "error") return console.error;
  return console.info;
}

/**
 * Centralized telemetry adapter.
 * This keeps callsites stable while we can later swap to Sentry/Fundebug.
 */
export function reportEvent(payload: MonitorPayload) {
  const level = payload.level ?? "info";
  const log = toLogLevel(level);
  const eventPayload = {
    event: payload.event,
    level,
    message: payload.message ?? null,
    tags: payload.tags ?? {},
    extra: payload.extra ?? {},
    appEnv: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
    timestamp: new Date().toISOString(),
  };
  log("[monitor]", eventPayload);

  if (typeof window !== "undefined") {
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventPayload),
      keepalive: true,
    }).catch(() => {
      // avoid throwing in UI paths
    });
  }
}
