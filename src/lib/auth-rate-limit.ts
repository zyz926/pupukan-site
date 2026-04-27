import { getRedis } from "@/lib/redis";

type AttemptInfo = {
  count: number;
  firstFailedAt: number;
  blockedUntil: number;
};

const attempts = new Map<string, AttemptInfo>();

const WINDOW_SEC = 10 * 60;
const MAX_FAILURES = 5;
const BLOCK_SEC = 15 * 60;

function now() {
  return Date.now();
}

function purgeExpired() {
  const t = now();
  for (const [key, info] of attempts) {
    if (info.blockedUntil <= t && t - info.firstFailedAt > WINDOW_SEC * 1000) {
      attempts.delete(key);
    }
  }
}

function memIsBlocked(key: string) {
  purgeExpired();
  const info = attempts.get(key);
  if (!info) return false;
  return info.blockedUntil > now();
}

function memMarkFailure(key: string) {
  purgeExpired();
  const t = now();
  const current = attempts.get(key);

  if (!current || t - current.firstFailedAt > WINDOW_SEC * 1000) {
    attempts.set(key, {
      count: 1,
      firstFailedAt: t,
      blockedUntil: 0,
    });
    return;
  }

  const nextCount = current.count + 1;
  const blockedUntil = nextCount >= MAX_FAILURES ? t + BLOCK_SEC * 1000 : 0;

  attempts.set(key, {
    count: nextCount,
    firstFailedAt: current.firstFailedAt,
    blockedUntil,
  });
}

function memClear(key: string) {
  attempts.delete(key);
}

export async function isLoginBlocked(key: string): Promise<boolean> {
  const r = getRedis();
  if (!r) {
    return memIsBlocked(key);
  }
  try {
    const blocked = await r.get(`login:block:${key}`);
    return blocked === "1";
  } catch {
    return memIsBlocked(key);
  }
}

export async function markLoginFailure(key: string): Promise<void> {
  const r = getRedis();
  if (!r) {
    memMarkFailure(key);
    return;
  }
  try {
    const n = await r.incr(`login:fails:${key}`);
    if (n === 1) {
      await r.expire(`login:fails:${key}`, WINDOW_SEC);
    }
    if (n >= MAX_FAILURES) {
      await r.set(`login:block:${key}`, "1", "EX", BLOCK_SEC);
    }
  } catch {
    memMarkFailure(key);
  }
}

export async function clearLoginFailures(key: string): Promise<void> {
  const r = getRedis();
  if (!r) {
    memClear(key);
    return;
  }
  try {
    await r.del(`login:fails:${key}`, `login:block:${key}`);
  } catch {
    memClear(key);
  }
}
