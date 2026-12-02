'use strict';

/**
 * Tests for resolve-piece-content: which values it renders (the two text fields of an assembled piece page), and
 * that it renders them through statico's Markdown built-in (tools.markdown). How a value is rendered is statico's,
 * and tested there (statico/test/builtins/markdown.test.js). Run: node --test (in this folder).
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { isAssembledPiece, transform } = require('./transformation');

/** tools as statico gives them, with a stand-in Markdown built-in that marks what it was handed. */
function toolsWith(lines = []) {
  return {
    log: line => lines.push(line),
    markdown: {
      auto: value => `<md>${value}</md>`,
      classify: () => 'inline-md',
    },
  };
}

function run(value, tools = toolsWith()) {
  const output = { response: true };
  transform({ template: 'piece.html', value }, output, tools);
  return output.response;
}

describe('isAssembledPiece', () => {
  it('is an object with both pieceNotes and pieceSummary', () => {
    assert.equal(isAssembledPiece({ pieceNotes: '', pieceSummary: '' }), true);
    assert.equal(isAssembledPiece({ pieceNotes: '' }), false);
    assert.equal(isAssembledPiece({ pieceSummary: '' }), false);
  });

  it('is not null, an array, a string, or a raw piece', () => {
    assert.equal(isAssembledPiece(null), false);
    assert.equal(isAssembledPiece([]), false);
    assert.equal(isAssembledPiece('piece'), false);
    assert.equal(isAssembledPiece({ slug: 'x', summary: {}, programNotes: {} }), false);
  });
});

describe('transform', () => {
  it('lets values that are not piece pages through', () => {
    assert.equal(run({ title: 'hello' }), true);
    assert.equal(run('just a string'), true);
    assert.equal(run(null), true);
  });

  it('renders the two text fields through tools.markdown, nothing else', () => {
    const page = { pieceTitle: '# Title', pieceSummary: 'summary', pieceNotes: 'notes' };
    assert.deepEqual(run(page), { pieceTitle: '# Title', pieceSummary: '<md>summary</md>', pieceNotes: '<md>notes</md>' });
  });

  it('leaves an empty field as it is', () => {
    assert.deepEqual(run({ pieceSummary: null, pieceNotes: '' }), { pieceSummary: null, pieceNotes: '' });
  });

  it('does not change the value it was given', () => {
    const page = { pieceSummary: 'summary', pieceNotes: 'notes', nested: { a: 1 } };
    const result = run(page);
    assert.deepEqual(page, { pieceSummary: 'summary', pieceNotes: 'notes', nested: { a: 1 } });
    assert.notEqual(result.nested, page.nested);
  });

  it('logs what each field was taken for', () => {
    const lines = [];
    run({ pieceSummary: 'summary', pieceNotes: 'notes' }, toolsWith(lines));
    assert.deepEqual(lines, ['  [resolve-piece-content] pieceSummary → inline-md',
      '  [resolve-piece-content] pieceNotes → inline-md']);
  });

  it('names the field when rendering fails', () => {
    const tools = toolsWith();
    tools.markdown.auto = () => { throw new Error('File not found: "x.md"'); };
    assert.throws(() => run({ pieceSummary: 'x.md', pieceNotes: '' }, tools),
      /\[resolve-piece-content\] Failed processing "pieceSummary": File not found/);
  });
});
