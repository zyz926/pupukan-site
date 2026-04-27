import pino from "pino";

/**
 * 结构化日志：生产 JSON 输出便于接入 Loki / ELK / 云日志；设置 LOG_LEVEL=debug 可降噪。
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
});
