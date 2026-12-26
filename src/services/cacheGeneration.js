// Monotonic invalidation token for offline writes. Authentication transitions
// and explicit cache clears advance it; ordinary token refreshes do not.
let cacheWriteGeneration = 0;

export function getCacheWriteGeneration() {
  return cacheWriteGeneration;
}

export function invalidateCacheWrites() {
  cacheWriteGeneration += 1;
  return cacheWriteGeneration;
}
