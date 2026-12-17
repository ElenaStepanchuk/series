/** Aborts when the caller cancels, or when the request takes longer than `timeoutMs`. */
export function withTimeout(timeoutMs: number, signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs)
  if (!signal) return timeout
  // By hand: AbortSignal.any is missing in browsers that the build still targets.
  const combined = new AbortController()
  for (const source of [signal, timeout]) {
    const abort = () => combined.abort(source.reason)
    if (source.aborted) abort()
    else source.addEventListener('abort', abort, { once: true })
  }
  return combined.signal
}

/**
 * Rejects if `promise` is not settled within `timeoutMs`. The promise itself goes on, so a
 * cached request can still serve later callers.
 */
export function within<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out')), timeoutMs)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}
