/**
 * Failure-message digestion for run records.
 *
 * The implementation now lives in `src/shared/errors.ts`, beside the redaction
 * it must run after. This file stays as the module's historical import path so
 * existing callers and tests keep working; it is a re-export, not a second copy.
 */
export { ERROR_DIGEST_TRIGGER, digestLongMessage } from '../../shared/errors.js';
