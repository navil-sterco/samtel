import { API_URL, REVALIDATE } from "../config/config";

type ApiFetchOptions = Omit<RequestInit, 'cache'> & {
  revalidate?: number;
  cache?: 'no-store' | 'force-cache' | 'default';
  timeoutMs?: number;
};

export type ApiResult<T = any> = {
  data: T | null;
  error: any;
  status: number;

};

const DEFAULT_REVALIDATE = Number(REVALIDATE ?? 120);
const DEFAULT_TIMEOUT_MS = 8000;
const SLOW_CALL_MS = 2000;


export async function apiFetch<T = any>(
  endpoint: string,
  options?: ApiFetchOptions,
): Promise<ApiResult<T>> {

  const start = Date.now();

  const {
    revalidate = DEFAULT_REVALIDATE,
    cache,
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    ...restOptions
  } = options ?? {};

  const isServer = typeof window === "undefined";

  try {
    const { revalidate = DEFAULT_REVALIDATE, cache, headers, ...restOptions } = options ?? {};
    const isServer = typeof window === "undefined";

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...restOptions,
      signal: restOptions.signal ?? AbortSignal.timeout(timeoutMs),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(headers as Record<string, string> | undefined),
      },
      ...(cache === 'no-store'
        ? { cache: 'no-store' as const }
        : isServer
          ? { next: { revalidate } }
          : {}),
    });


    let json: any = null;
    try {
      json = await response.json();
    } catch {
      /* empty or non-JSON body */
    }

    if (!response.ok) {
      return {
        data: null,
        error:
          json?.errors ??
          json?.message ??
          `Request failed with status ${response.status}`,
        status: response.status,
      };
    }

    return { data: json as T, error: null, status: response.status };

  } catch (err) {
    console.error(`[API FAILED] ${endpoint}`, {
      duration: Date.now() - start,
      error: (err as Error)?.message ?? err,

    });
  return {
      data: null,
      error: (err as Error)?.message ?? "Unknown error",
      status: 0,
    };

  }
}