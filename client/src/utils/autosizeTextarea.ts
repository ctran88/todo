/** Grow/shrink a textarea to fit content up to a max height (viewport-capped). */

function viewportCappedMaxHeight(fraction: number, capPx: number): number {
  return Math.min(Math.round(window.innerHeight * fraction), capPx)
}

function autosize(
  el: HTMLTextAreaElement | null,
  minHeightPx: number,
  maxHeightPx: number,
): void {
  if (!el) {
    return
  }
  el.style.height = '0px'
  const natural = el.scrollHeight
  const h = Math.max(minHeightPx, natural)
  el.style.height = `${Math.min(h, maxHeightPx)}px`
  el.style.overflowY = natural > maxHeightPx ? 'auto' : 'hidden'
}

export function autosizeListTitle(el: HTMLTextAreaElement | null): void {
  autosize(el, 48, viewportCappedMaxHeight(0.35, 192))
}

export function autosizeItemEditor(el: HTMLTextAreaElement | null): void {
  autosize(el, 44, viewportCappedMaxHeight(0.6, 352))
}
