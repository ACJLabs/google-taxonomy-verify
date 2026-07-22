// Google's official Product Taxonomy, bundled as data, plus lookup/verification helpers.
//
// The verification function exists for a specific, LLM-era reason: asked to classify a product into
// Google's taxonomy, an LLM will confidently return a leaf_id that looks plausible but doesn't match
// its own claimed category path — or doesn't exist at all. Since the real taxonomy is public, fixed
// reference data, there's no reason to trust a probabilistic guess for something that has exactly one
// objectively correct answer per path — verify it deterministically instead.

import taxonomy from "./data/google-taxonomy-2021-09-21.json" with { type: "json" };

interface TaxonomyRow {
  ID: string;
  Cat1: string;
  Cat2: string;
  Cat3: string;
  Cat4: string;
  Cat5: string;
  Cat6: string;
  Cat7: string;
}

function rowPath(row: TaxonomyRow): string[] {
  return [row.Cat1, row.Cat2, row.Cat3, row.Cat4, row.Cat5, row.Cat6, row.Cat7].filter((c) => c.length > 0);
}

const ROWS = taxonomy as TaxonomyRow[];
const BY_ID = new Map<string, string[]>(ROWS.map((row) => [row.ID, rowPath(row)]));
const BY_PATH_KEY = new Map<string, string>(ROWS.map((row) => [rowPath(row).join(" > "), row.ID]));

/**
 * True only if `leafId` is a real node in Google's taxonomy AND its actual path matches the claimed
 * `path` exactly. A path mismatch (right ID, wrong claimed path, or vice versa) is treated the same as
 * an outright-fake ID — either way, the claim doesn't check out. This is the check to run before
 * trusting any LLM-classifier's leaf_id output.
 */
export function isVerifiedGoogleLeafId(leafId: string, claimedPath: string[]): boolean {
  const realPath = BY_ID.get(leafId);
  if (!realPath) return false;
  return realPath.length === claimedPath.length && realPath.every((seg, i) => seg === claimedPath[i]);
}

/** Returns the real category path for a taxonomy ID, or `null` if the ID doesn't exist. */
export function lookupGoogleTaxonomyPath(leafId: string): string[] | null {
  return BY_ID.get(leafId) ?? null;
}

/** Reverse of `lookupGoogleTaxonomyPath` — the ID for an exact, full category path (e.g.
 * `["Apparel & Accessories", "Clothing", "Shirts & Tops"]`), or `null` if no exact match exists.
 * Path segments must match exactly, including case and level — this is not a fuzzy search. */
export function findGoogleTaxonomyId(path: string[]): string | null {
  return BY_PATH_KEY.get(path.join(" > ")) ?? null;
}

/** Total number of taxonomy entries bundled (5,595 as of the 2021-09-21 snapshot this package ships). */
export function googleTaxonomyEntryCount(): number {
  return ROWS.length;
}
