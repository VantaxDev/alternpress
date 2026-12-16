# Prioritized correctness backlog

Statuses describe the integrated source; deployment is a separate operation.

## P1 — Table/fence boundary (integrated via PR #15)

A table followed immediately by `~~~lang|extra` or a valid backtick equivalent
used to consume the fence and its pipe-bearing content as table rows. Links or
images intended as literal code became active, and the closer could open an
unintended code block over following prose. This is a rendering/diagnostics
correctness defect, not a demonstrated raw-HTML execution vulnerability.

The candidate shares one opening-fence recognizer between normal block parsing
and table continuation. A valid fence ends the table before it is consumed.
Invalid backtick info, short markers and unsupported indentation stay rows.
`tests/markdown-table-fences.php` covers both marker types, indentation, empty
table body, EOF, near closers, CRLF, diagnostics, public/editor rendering and
500 alternating table/fence blocks. No broader table grammar is introduced.

## P2 — Table/block interruption rules (implemented and integration-tested)

Pipe-bearing headings, list items and quotes now end a preceding table without
a blank line, using exactly the same patterns as standalone blocks. Previously
they became rows; extra cells, including real link targets, could be discarded.
`tests/markdown-table-blocks.php` covers exact HTML, header-only tables, supported
indentation, invalid lookalikes, explicit pipe-prefixed rows, CRLF, EOF,
diagnostics, public/editor rendering and 500 alternating tables/blocks.
This follows the P1 fix in the integrated source; no live deployment is implied.

The existing heading/list/quote grammar is preserved, including its indentation
limits and flat containers. To keep a marker-bearing line as a table row, use
an explicit leading `|`. General table escaping and nested containers remain
separate work; they are not broadened by this boundary fix.

## P3 — Deliberate Markdown subset limits

Mixed text/image link labels, multiple images per link, arbitrary nested labels,
parenthesized URL destinations and nested containers remain unsupported.
Do not broaden these implicitly while fixing unrelated escaping or boundaries.

## P2 — Preview freshness while editing (review candidate)

Editing the Markdown now dismisses a preview of the previous text, including
when an older request is still in flight. Reopen the preview to render the
current text; switching languages does not move the viewport when a response
arrives for a hidden translation. Preview still does not save or publish.

Local regression: `node tests/admin-preview-browser.mjs` (Chromium; set
`CHROMIUM` if needed). Delayed responses are controlled in the browser fixture;
The fixture also checks obsolete transport/endpoint failures and programmatic
textarea changes without input events; no runtime behavior is changed by those
additional assertions. Deferred JSON success/failure, retry, hidden-translation edit isolation and close/reopen with identical snapshots (late JSON success and failure) are also covered. Empty drafts, successful empty HTML, closing and subsequent editing are also covered. The authenticated PHP markup and actual preview endpoint are covered by
`python3 tests/security-http.py`.

Review reproduction, the exact 35-assertion browser inventory, HTTP boundaries
and remaining manual/CI gaps: [editor preview review](editor-preview-review.md).

## Integrated review history

The combined Markdown changes were merged in PR #13, including list starts
and thematic breaks. PR #14 established GPL-3.0-only for current source with
prior MIT notices retained. PR #15 integrated the table/fence boundary.
Preserve those histories and do not reapply stale alternative implementations.
The table/block follow-up is included with the combined feature integration;
the remaining P3 limits above are deliberate, not undelivered ready code.
