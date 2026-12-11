/** Workers 的 Cache API；next dev（Node）沒有 caches，回傳 undefined 就不快取 */
export function edgeCache(): Cache | undefined {
	const c = (globalThis as { caches?: { default?: Cache } }).caches;
	return c?.default;
}
