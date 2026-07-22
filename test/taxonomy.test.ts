import { describe, expect, test } from "bun:test";
import {
  findGoogleTaxonomyId,
  googleTaxonomyEntryCount,
  isVerifiedGoogleLeafId,
  lookupGoogleTaxonomyPath,
} from "../src/taxonomy.ts";

// Real entries from the bundled 2021-09-21 snapshot, independently verified against the raw JSON file
// (not invented): ID 212 = "Apparel & Accessories > Clothing > Shirts & Tops"; ID 5598 = "Apparel &
// Accessories > Clothing > Outerwear > Coats & Jackets" — the exact real-world fabrication case that
// motivated this package (a vision classifier confidently returned 212 for a winter parka).
const SHIRTS_AND_TOPS_ID = "212";
const SHIRTS_AND_TOPS_PATH = ["Apparel & Accessories", "Clothing", "Shirts & Tops"];
const COATS_AND_JACKETS_ID = "5598";
const COATS_AND_JACKETS_PATH = ["Apparel & Accessories", "Clothing", "Outerwear", "Coats & Jackets"];

describe("isVerifiedGoogleLeafId", () => {
  test("accepts a real ID with its matching real path", () => {
    expect(isVerifiedGoogleLeafId(SHIRTS_AND_TOPS_ID, SHIRTS_AND_TOPS_PATH)).toBe(true);
  });

  test("rejects a real ID paired with a different real category's path (the winter-parka fabrication case)", () => {
    // The exact real bug this package exists to catch: model claimed ID 212 for a winter parka, whose
    // real category is Coats & Jackets, not Shirts & Tops.
    expect(isVerifiedGoogleLeafId(SHIRTS_AND_TOPS_ID, COATS_AND_JACKETS_PATH)).toBe(false);
  });

  test("rejects an ID that doesn't exist in the taxonomy at all", () => {
    expect(isVerifiedGoogleLeafId("999999999", SHIRTS_AND_TOPS_PATH)).toBe(false);
  });

  test("rejects a real ID with a path that's a truncated prefix of the real one", () => {
    expect(isVerifiedGoogleLeafId(COATS_AND_JACKETS_ID, ["Apparel & Accessories", "Clothing"])).toBe(false);
  });

  test("rejects a real ID with an otherwise-correct path in the wrong order", () => {
    expect(isVerifiedGoogleLeafId(SHIRTS_AND_TOPS_ID, ["Clothing", "Apparel & Accessories", "Shirts & Tops"])).toBe(
      false,
    );
  });
});

describe("lookupGoogleTaxonomyPath", () => {
  test("returns the real path for a known ID", () => {
    expect(lookupGoogleTaxonomyPath(COATS_AND_JACKETS_ID)).toEqual(COATS_AND_JACKETS_PATH);
  });

  test("returns null for an unknown ID", () => {
    expect(lookupGoogleTaxonomyPath("not-a-real-id")).toBeNull();
  });
});

describe("findGoogleTaxonomyId", () => {
  test("returns the real ID for an exact known path", () => {
    expect(findGoogleTaxonomyId(SHIRTS_AND_TOPS_PATH)).toBe(SHIRTS_AND_TOPS_ID);
  });

  test("returns null for a path that doesn't exist exactly", () => {
    expect(findGoogleTaxonomyId(["Not", "A", "Real", "Category"])).toBeNull();
  });

  test("returns null for a path mixing real segments from unrelated branches", () => {
    // "Shirts & Tops" is real, but never appears directly under "Electronics" in the real taxonomy.
    expect(findGoogleTaxonomyId(["Electronics", "Shirts & Tops"])).toBeNull();
  });
});

describe("googleTaxonomyEntryCount", () => {
  test("matches the documented snapshot size", () => {
    expect(googleTaxonomyEntryCount()).toBe(5595);
  });
});
