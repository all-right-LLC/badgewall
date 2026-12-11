"use client";

/** 控制台呼叫自己的 API；失敗時丟出帶錯誤碼的例外 */
export class ApiError extends Error {
	constructor(
		public code: string,
		public status: number,
		public details?: unknown,
	) {
		super(code);
	}
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
	const res = await fetch(path, {
		method: init.method ?? (init.body ? "POST" : "GET"),
		headers: init.body ? { "content-type": "application/json" } : undefined,
		body: init.body ? JSON.stringify(init.body) : undefined,
	});
	const data = (await res.json().catch(() => ({}))) as { error?: string; details?: unknown };
	if (!res.ok) throw new ApiError(data.error ?? "REQUEST_FAILED", res.status, data.details);
	return data as T;
}
