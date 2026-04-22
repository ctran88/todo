/** Returns a debounced function; repeated calls within `ms` reset the timer. */
export function debounce<T extends unknown[]>(
  fn: (...args: T) => void | Promise<void>,
  ms: number,
): (...args: T) => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  return (...args: T) => {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      timer = undefined
      fn(...args)
    }, ms)
  }
}
