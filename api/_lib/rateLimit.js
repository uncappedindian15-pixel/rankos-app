import crypto from 'node:crypto';

const memoryBuckets = new Map();
const CLEANUP_INTERVAL_MS = 60_000;
let lastCleanupAt = 0;

function requestIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : String(forwarded || '').split(',')[0];
  return String(first || req?.headers?.['x-real-ip'] || 'unknown').trim().slice(0, 100) || 'unknown';
}

function memoryLimit(key, limit, windowSeconds, now = Date.now()) {
  if (now - lastCleanupAt >= CLEANUP_INTERVAL_MS) {
    for (const [bucketKey, bucket] of memoryBuckets) {
      if (bucket.resetAt <= now) memoryBuckets.delete(bucketKey);
    }
    lastCleanupAt = now;
  }
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1, retryAfter: windowSeconds };
  }
  bucket.count += 1;
  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
  };
}

async function upstashLimit(key, limit, windowSeconds) {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]); end; local ttl=redis.call('TTL',KEYS[1]); return {n,ttl}";
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(['EVAL', script, 1, key, windowSeconds]),
    signal: AbortSignal.timeout(1500)
  });
  if (!response.ok) throw new Error(`Rate-limit store returned HTTP ${response.status}`);
  const result = await response.json();
  const values = result?.result;
  if (!Array.isArray(values) || !Number.isFinite(Number(values[0]))) throw new Error('Invalid rate-limit store response');
  const count = Number(values[0]);
  const retryAfter = Math.max(1, Number(values[1]) || windowSeconds);
  return { allowed: count <= limit, remaining: Math.max(0, limit - count), retryAfter };
}

export async function enforceRateLimit(req, res, { name = 'api', limit = 60, windowSeconds = 60 } = {}) {
  const identity = requestIp(req);
  const digest = crypto.createHash('sha256').update(identity).digest('hex').slice(0, 32);
  const path = String(req?.url || name).split('?')[0].replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 120);
  const key = `rankos:rl:${path}:${digest}`;
  let result;
  try {
    result = await upstashLimit(key, limit, windowSeconds);
  } catch (error) {
    // Keep availability if the optional shared store is temporarily unreachable; local
    // fallback is best-effort only and not a distributed security boundary.
    console.warn('[RANKOS API] Shared rate-limit store unavailable; using per-instance fallback.');
  }
  if (!result) result = memoryLimit(key, limit, windowSeconds);
  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfter));
    res.status(429).json({ ok: false, error: 'RATE_LIMITED', message: 'Too many requests. Please retry later.' });
    return false;
  }
  return true;
}
