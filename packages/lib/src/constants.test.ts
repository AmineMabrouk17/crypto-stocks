import { describe, expect, it } from "vitest";
import { FREE_MODELS } from "./constants";

// Mirrors `FreeModel["provider"]` in types.ts and the Rust `FREE_MODELS` provider
// strings. Every entry here must have a server-side key behind it.
const SUPPORTED_PROVIDERS = ["gemini", "nvidia"];

// Google stopped serving these to new accounts (see /root/api-test-report.md).
const RETIRED_MODEL_ID = /^gemini-(1\.5|2\.0)-/;

describe("FREE_MODELS", () => {
  it("offers at least five models", () => {
    expect(FREE_MODELS.length).toBeGreaterThanOrEqual(5);
  });

  it("has unique selection ids", () => {
    const ids = FREE_MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a non-empty modelId for every entry", () => {
    for (const model of FREE_MODELS) {
      expect(model.modelId.trim(), `modelId for ${model.id}`).not.toBe("");
      expect(model.label.trim(), `label for ${model.id}`).not.toBe("");
    }
  });

  it("only uses supported providers", () => {
    for (const model of FREE_MODELS) {
      expect(SUPPORTED_PROVIDERS).toContain(model.provider);
    }
  });

  it("defaults to gemini-3.5-flash-lite", () => {
    expect(FREE_MODELS[0].id).toBe("gemini-3.5-flash-lite");
    expect(FREE_MODELS[0].provider).toBe("gemini");
  });

  it("does not list retired Gemini 1.5/2.0 models", () => {
    for (const model of FREE_MODELS) {
      expect(model.modelId).not.toMatch(RETIRED_MODEL_ID);
      expect(model.id).not.toMatch(RETIRED_MODEL_ID);
    }
  });
});
