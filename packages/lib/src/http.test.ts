import { describe, expect, it } from "vitest";
import { HttpError, readJson } from "./http";

/**
 * The root cause of the "LIVE badge over a blank panel" bug: a fetcher that
 * calls `res.json()` without checking `res.ok` turns a 5xx JSON body into data.
 * `readJson` is the single gate every panel fetcher goes through, so these
 * assertions cover all of them.
 */
describe("readJson", () => {
  it("throws a typed error carrying the status on a 500", async () => {
    const res = new Response(JSON.stringify({ error: "upstream exploded" }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });

    await expect(readJson(res)).rejects.toBeInstanceOf(HttpError);
    await expect(readJson(res)).rejects.toMatchObject({ status: 500 });
  });

  it("throws on 429 so panels can say 'rate limited' instead of 'empty'", async () => {
    const res = new Response("{}", { status: 429 });

    await expect(readJson(res)).rejects.toMatchObject({ status: 429 });
  });

  it("resolves the body on 200", async () => {
    const res = new Response(JSON.stringify({ price: 60_965.22 }), { status: 200 });

    await expect(readJson(res)).resolves.toEqual({ price: 60_965.22 });
  });
});
