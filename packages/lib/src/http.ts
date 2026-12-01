/**
 * HTTP helpers shared by every panel fetcher.
 *
 * The bug this module exists for: a fetcher written as
 * `fetch(url).then((res) => res.json())` turns a 500 JSON body into data. The
 * panel then renders a "LIVE" badge over a blank chart. `readJson` is the one
 * gate that makes a non-2xx response an error instead of a payload.
 */

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message = `HTTP ${status}`) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

/** The slice of `Response` the gate needs, so tests can pass a real Response. */
export interface JsonResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export async function readJson<T>(res: JsonResponse): Promise<T> {
  if (!res.ok) throw new HttpError(res.status);
  return (await res.json()) as T;
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  return readJson<T>(await fetch(url, init));
}
