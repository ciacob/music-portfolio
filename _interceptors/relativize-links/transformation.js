'use strict';

/**
 * transformation.js — site.relativize-links
 *
 * Rewrites the site-root-relative href, src and action values of each HTML page relative to the page itself, so the
 * site works from any folder or host path:
 *
 *   Page written       : <out>/en/portfolio/music/fulgura.html
 *   Root-relative link : /assets/css/site.css
 *   Rewritten to       : ../../../assets/css/site.css
 *
 * The rewriting is statico's links built-in (`tools.links.relativize`); what stays here is which files it applies
 * to (HTML pages) and the log line.
 *
 * Fires as an output step interceptor. Receives:
 *   args["content"]   — the page about to be written
 *   args["file-path"] — the absolute path of the page
 *   args["out-dir"]   — the absolute path of the output folder (the site's root)
 *
 * Returns the rewritten page via output.response, or leaves it as it is.
 */

const path = require('path');

/**
 * @param {object}   args
 * @param {object}   output
 * @param {object}   tools   statico's: log, links
 */
function transform(args, output, tools) {
  const html     = args['content'];
  const filePath = args['file-path'];
  if (!filePath.endsWith('.html') || !html) return; // output.response stays true: written as it is

  const { html: rewritten, count } = tools.links.relativize(html, filePath, args['out-dir']);
  if (count > 0) {
    tools.log(`  [relativize-links] ${path.relative(args['out-dir'], filePath)}: ${count} link(s) relativized`);
    output.response = rewritten;
  }
}

module.exports = { transform };
