type Bucket = { reset: number; count: number };

const globalRate = globalThis as unknown as { rateBuckets?: Map<string, Bucket> };

export function allowRequest(key: string, limit: number, windowMs: number): boolean {
  const buckets = (globalRate.rateBuckets ??= new Map());
  const now = Date.now();
  if (buckets.size > 500) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.reset < now) buckets.delete(bucketKey);
    }
  }
  const current = buckets.get(key);
  if (!current || current.reset < now) {
    buckets.set(key, { reset: now + windowMs, count: 1 });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0]!.trim().slice(0, 80) : "local";
  return ip || "local";
}
