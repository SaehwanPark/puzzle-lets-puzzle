/** Header debug controls stay reachable at `?debug=1` and hidden otherwise. */
export function isDebugUiEnabled(
  search: string = typeof window === 'undefined' ? '' : window.location.search,
): boolean {
  return new URLSearchParams(search).has('debug');
}
