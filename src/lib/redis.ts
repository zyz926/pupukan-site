import Redis from "ioredis";

let client: Redis | null | undefined;

/**
 * 生产可设置 REDIS_URL=redis://:password@host:6379/0
 * 未设置时返回 null，调用方回退到进程内实现。
 */
export function getRedis(): Redis | null {
  if (client === undefined) {
    const url = process.env.REDIS_URL?.trim();
    if (!url) {
      client = null;
      return null;
    }
    try {
      client = new Redis(url, {
        maxRetriesPerRequest: 2,
      });
    } catch {
      client = null;
    }
  }
  return client;
}
