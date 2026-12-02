'use strict';

/**
 * transformation.js — site.resolve-piece-content
 *
 * A resolve step interceptor that makes HTML of the two text fields of an assembled piece page (`pieceSummary`,
 * `pieceNotes`: the piece's summary and programme notes in the page's language) before the page is stored in ctx.
 *
 * Each field goes through statico's Markdown built-in, `tools.markdown.auto`, which takes it by what it is: inline
 * HTML (passed through), a path to an .html file (read in), a path to an .md file (read, rendered), or inline
 * Markdown (rendered, "TBD" included). Paths are relative to the site, or root-relative; one leaving the site fails
 * the build. What stays here is which values are rendered: only assembled piece pages, only those two fields.
 *
 * Engine-injected args:
 *   args["value"]  — the value about to be stored in ctx
 */

// Top-level fields in the assembled piece page object to process
const PIECE_FIELDS = ['pieceSummary', 'pieceNotes'];

/**
 * Whether a value looks like an assembled piece page: an object with both `pieceNotes` and `pieceSummary`.
 *
 * @param {*} value
 * @returns {boolean}
 */
function isAssembledPiece(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    'pieceNotes'   in value &&
    'pieceSummary' in value
  );
}

/**
 * @param {object}   args
 * @param {*}        args["value"]  Value about to be stored in ctx
 * @param {object}   output
 * @param {object}   tools          statico's: log, markdown
 */
function transform(args, output, tools) {
  const value = args['value'];

  if (!isAssembledPiece(value)) return; // output.response stays true: stored as it is

  // Deep-clone the assembled object so we don't mutate the original
  const page = JSON.parse(JSON.stringify(value));

  for (const field of PIECE_FIELDS) {
    const content = page[field];
    if (!content) continue; // falsy — leave untouched

    tools.log(`  [resolve-piece-content] ${field} → ${tools.markdown.classify(content)}`);
    try {
      page[field] = tools.markdown.auto(content);
    } catch (e) {
      throw new Error(`[resolve-piece-content] Failed processing "${field}": ${e.message}`);
    }
  }

  output.response = page;
}

module.exports = { transform, isAssembledPiece };
