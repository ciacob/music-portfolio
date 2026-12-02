'use strict';

/**
 * Tests for relativize-links: which pages it rewrites (HTML ones), and that it rewrites them through statico's links
 * built-in, with the output folder statico gives (args['out-dir']). How links are rewritten is statico's, and tested
 * there (statico/test/builtins/links.test.js). Run: node --test (in this folder).
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { transform } = require('./transformation');

/** tools as statico gives them, with a stand-in links built-in rewriting every "/" to "./" and counting them. */
function toolsWith(lines = [], calls = []) {
  return {
    log: line => lines.push(line),
    links: {
      relativize: (html, filePath, outDir) => {
        calls.push([filePath, outDir]);
        const count = (html.match(/"\//g) || []).length;
        return { html: html.replace(/"\//g, '"./'), count };
      },
    },
  };
}

function run(args, tools = toolsWith()) {
  const output = { response: true };
  transform(args, output, tools);
  return output.response;
}

const page = (content, file = '/out/en/home.html') => ({ content, 'file-path': file, 'out-dir': '/out' });

describe('transform', () => {
  it('rewrites an HTML page through tools.links, with the output folder statico gives', () => {
    const calls = [];
    assert.equal(run(page('<a href="/en/x.html">'), toolsWith([], calls)), '<a href="./en/x.html">');
    assert.deepEqual(calls, [['/out/en/home.html', '/out']]);
  });

  it('lets a page with nothing to rewrite through', () => {
    assert.equal(run(page('<a href="x.html">')), true);
  });

  it('leaves files that are not HTML, and empty pages', () => {
    const calls = [];
    assert.equal(run(page('<a href="/x">', '/out/feed.xml'), toolsWith([], calls)), true);
    assert.equal(run(page(''), toolsWith([], calls)), true);
    assert.deepEqual(calls, []);
  });

  it('logs how many links of which page it rewrote', () => {
    const lines = [];
    run(page('<a href="/a"><a href="/b">', '/out/en/portfolio/x.html'), toolsWith(lines));
    assert.deepEqual(lines, ['  [relativize-links] en/portfolio/x.html: 2 link(s) relativized']);
  });
});
