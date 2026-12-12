import { validateReview } from "./data-file.mjs";
// Deterministic pure-Node verifier for canonical data-file submissions (stage: data-check).
import { parseStrictJson } from './lib/strict-json.mjs';

export const STAGE = "data-check";
export const CHECKER_KIND = 'data-file';
export const ALLOWED_LICENCES = new Set(["CC0-1.0"]);
export const REQUIRE_ATTESTED_ORIGINAL = true;
export const MAX_BYTES = 65536;

const FORBIDDEN_TIMESTAMP_KEYS = new Set(['timestamp', 'created_at', 'updated_at', 'fetched_at', 'generated_at']);

export function verifySubmission({ itemId, files, text, bundleSha256 = '' }) {
  const fail = (reason) => ({ stage: STAGE, item_id: itemId, bundle_sha256: bundleSha256, accepted: false, reason });
  const raw = typeof text === 'string' ? text : (Array.isArray(files) && files.length === 1 ? files[0].text : null);
  if (typeof raw !== 'string' || raw.length === 0) return fail('submission file is empty');
  const bytes = Buffer.byteLength(raw, 'utf8');
  if (bytes > MAX_BYTES) return fail(`file size ${bytes} exceeds cap ${MAX_BYTES} bytes`);
  if (raw.includes('\r')) return fail('canonical file must use LF line endings (no CR)');
  if (!raw.endsWith('\n')) return fail('canonical file must end with a single trailing LF newline');

  let doc;
  try { doc = parseStrictJson(raw, { maxDepth: 10, maxLength: MAX_BYTES }); } catch (err) {
    return fail(`invalid strict JSON (${err.message})`);
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return fail('root JSON value must be an object');

  const keys = Object.keys(doc);
  const sorted = [...keys].sort();
  if (!keys.every((k, idx) => k === sorted[idx])) {
    return fail('top-level JSON keys must be sorted alphabetically for consistency');
  }
  for (const k of keys) {
    if (FORBIDDEN_TIMESTAMP_KEYS.has(k)) return fail(`disallowed non-deterministic timestamp key '${k}'`);
  }
  if (typeof doc.licence !== 'string' || !ALLOWED_LICENCES.has(doc.licence)) {
    return fail(`licence '${doc.licence ?? 'missing'}' is not allowed (expected ${[...ALLOWED_LICENCES].join(' or ')})`);
  }
  if (REQUIRE_ATTESTED_ORIGINAL && doc.attested_original !== true) {
    return fail('attested_original must be boolean true');
  }

  const problem = validateReview(itemId, doc);
  if (problem) return fail(problem);
  return {
    stage: STAGE,
    item_id: itemId,
    bundle_sha256: bundleSha256,
    accepted: true,
    summary: `${itemId}: canonical record (${keys.length} keys, ${bytes} B)`,
    stats: { keys: keys.length, bytes },
  };
}
