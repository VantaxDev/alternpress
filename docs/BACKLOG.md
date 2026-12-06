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

## P1 — Required directory types (draft review candidate, Nov 19)

This review promotes the existing `e194221` implementation, not a new parallel
fix. Required content/cache/storage/media paths that are files now emit a
path-specific `not_directory` error, mark the inventory incomplete and suppress
unreliable orphan-photo suggestions. Ordinary nested files remain supported.
The 35-check regression covers all four paths, exact counts, recovery and
unchanged bytes. No files are deleted by diagnostics.

This branch is based on main, not stacked on PR #17. Missing-directory and
special-file fixes remain separate; no combined compatibility is claimed.
PR #17 was rechecked Nov 19: OPEN draft at `6190cfb`, both CI runs successful.
Its Nov 18 test-only follow-up and Nov 19 handoff remain preserved separately.

## P1 — Special filesystem entries (stacked draft review, Nov 19)

Promotes the existing Nov15 `517a3b3` implementation, with interaction tests on
PR18 head `a8e8567`. Nested FIFO/socket/device entries cannot be read as normal
sources: report a path-specific warning, mark the inventory incomplete and
suppress orphan suggestions. No special entry is opened or removed by scanning.
Required top-level paths retain PR18's `not_directory` error; mixed fixtures
verify that an adjacent nested FIFO still gets exactly one warning.

This branch is stacked on `fix/diagnostics-directory-types-review` (PR18), not
on main or PR17. Original local candidate remains preserved. Unix FIFO/socket
fixtures are covered; Windows skips this Unix-only test and devices are not
created. Other publication/URL candidates remain independent and unintegrated.

## P1 — Raw URL entity semantics (stacked review, Nov 19)

Promotes existing `f6291d3`, not a duplicate implementation. Decode HTML entities
once when extracting rendered Markdown attributes; preserve raw CSS/custom-CSS
and cover metadata URL bytes. This prevents false missing/orphan results and
accidental references to decoded-lookalike filenames. Renderer target checks
and partial-inventory interaction cases supplement the original regressions.

Stacked on PR19 head `e611713` (which depends on PR18); neither includes PR17.
No parser or public rendering change. Original local candidate is preserved.
Unix FIFO interaction runs where supported; device/Windows behavior is not
established by this test. Publication/scheme/alias candidates remain separate.

## P1 — Longest URL alias prefix (stacked review, Nov 19)

Promotes existing `2c958f0` (no new resolver implementation): prefer the most
specific matching alias prefix on the same host/port instead of registration
order. Nested install/canonical aliases previously caused false missing targets
and orphan-image suggestions. Segment-boundary matching remains unchanged.
Original60 checks plus8 interaction checks cover PR20 entity-bearing raw CSS
and Markdown targets with both complete and wrong-directory inventories.

Stacked explicitly on PR20 head `a4bebc6` (PR19/18 below it), not on main or PR17.
Original candidate preserved. Scheme-case/publication candidates remain separate;
no combined compatibility claim for them. No public routing changes.

## P1 — Case-insensitive URL scheme defaults (stacked review, Nov19)

Promotes existing `2ea9a74`: lowercase the scheme when inferring default ports
at both alias registration and link resolution. Upper/mixed-case HTTPS must
use443, not80. Explicit ports and host/port matching are unchanged. Original209
checks plus10 interactions cover mixed-case nested canonical aliases, raw entity
retention and partial-inventory orphan suppression.

Stacked on PR21 head `eee6da7` (PR20/19/18 below), not main or PR17. Original
candidate preserved. Publication-timing candidate remains independent. No public
routing change; HTTP(S) URLs are not fetched by diagnostics or these tests.

## P1 — Scheduled diagnostic destinations (stacked review, Nov19)

Promotes existing `bf9e1e3`: reuse the unchanged publication predicate through
`lib/publication.php`; future/invalid-time posts, post attachments and privacy
notices are not accepted as public destinations. Draft/scheduled source images
remain retained. Other page behavior remains unchanged. Updater REQUIRED list
and isolated bootstrap fixtures include the shared module.

Stacked on PR22 head `d6610f2` (PR21/20/19/18 below), not main or PR17.
Original100 diagnostic checks plus8 stack interactions; offline module/load-order
and package dependency tests do not run an update or HTTP health probe. Public
publication policy/function bodies are moved verbatim, not broadened.

## P1 — Missing-tree compatibility promotion (stacked review, Nov19)

Promotes ONLY PR17 lineage `6190cfb` runtime once, plus dependent Nov18 test-only
follow-up `22bb347` (all11 multi-missing subsets). Does not also apply original
`00ec8a2`. Missing trees mark the inventory incomplete and suppress unreliable
orphans, retaining exact errors. PR17 remains unchanged as original review source.

Stacked on PR23 head `568836b` (PR22/21/20/19/18 below). All seven original runtime
gaps are now combined in this review stack, not main/deployed. Single/multi-tree
regressions plus mixed missing/wrong-type/FIFO cases verify publication scheduling,
mixed-case nested aliases and entity-bearing media references without new policy.
The Nov18 follow-up is test coverage, not another runtime fix. Full-release and
HTTP verification remain separate; no release/deployment readiness claim.

## P1 — Network-path URLs inherit the origin scheme (new review, Nov21)

References such as `//example.test/blog/media/image.jpg` previously defaulted
to HTTPS even on HTTP sites. Diagnostics skipped the real local reference and
could suggest its image as orphan. Inherit the known origin scheme (canonical
site URL fallback for standalone scans), not the origin port. Explicit schemes
and ports preserve existing matching. Without either configured scheme, retain
the previous HTTPS fallback. No URL fetch or public routing changes.

Stacked on PR24 `2f47ab8`; this is a new gap, not reapplication of the seven
original fixes. Tests cover custom CSS and local stylesheet references, HTTP/HTTPS case,
explicit ports, non-inheritance of origin ports and canonical-only scans.
The original PR17 and stack PR18–24 remain unchanged; no main integration.

## P1 — Custom CSS network-path URLs in subdirectories (review, Nov25)

Trusted config/legacy custom CSS previously rewrote `url(//cdn.example/image.png)` as an installation
path such as `/blog/cdn.example/image.png`, breaking backgrounds and fonts.
Skip installation-prefix rewriting for network-path URLs; keep existing handling
of single-slash paths, already-prefixed paths and relative/absolute URLs.
Tests cover root/nested installs, quoting, explicit ports, query/fragments and
mixed declarations. Admin CSS still rejects external/network-path resources; regression-tested.
No renderer filtering or CSS validation policy changes.

Stacked on PR25 `152f9d2`; CI-only candidate `af17dc5` and later local test/docs
candidates remain independent and preserved. This fixes served CSS, not another
diagnostic-only or test-only candidate. No main integration or deployment.

## Pending diagnostics correctness review (not integrated)

The integrated diagnostics still has the following correctness gaps. Local
candidates exist, but are independent changes based on `b530505`, not a combined
or deployment-tested release. Review their overlap before integration; do not
reapply them as new fixes merely because main still exhibits the defects.

| Gap | Existing local candidate | Commit |
| --- | --- | --- |
| Future/invalid-time publications accepted as public link destinations | `fix/diagnostics-scheduled-targets-2026-11-09` | `bf9e1e3` |
| Uppercase HTTP(S) schemes infer incorrect default ports | `fix/diagnostics-url-scheme-2026-11-10` | `2ea9a74` |
| Nested aliases select a shorter prefix before the more specific one | `fix/diagnostics-alias-prefix-2026-11-11` | `2c958f0` |
| Raw CSS/cover URLs are incorrectly HTML-entity-decoded | `fix/diagnostics-raw-url-entities-2026-11-12` | `f6291d3` |
| Missing required directories leave scan completeness true | `fix/diagnostics-missing-directories-2026-11-13` | `00ec8a2` |
| Required paths of the wrong type leave scan completeness true | `fix/diagnostics-directory-types-2026-11-14` | `e194221` |
| Unsupported filesystem entries are silently skipped | `fix/diagnostics-special-files-2026-11-15` | `517a3b3` |

The scan-completeness gaps can produce unreliable orphan-photo candidates.
Diagnostics never deletes these candidates; manually verify references before
acting on them. The URL and publication candidates affect the same diagnostics
module, while publication also introduces a shared runtime module and updater
packaging requirements. Individual passing tests do not establish combined
compatibility. Re-run the full regression suite on any combined candidate.
The seven branches above identify the original local candidates, not promises
of availability in a released version. Markdown P3 limits remain deliberate.

### Missing-tree review handoff (2026-11-19)

The missing-directory candidate has a separate review lineage; do not count it
as an eighth independent runtime fix:

| Role | Branch | Commit | Base (ancestor) |
| --- | --- | --- | --- |
| Original implementation | `fix/diagnostics-missing-directories-2026-11-13` | `00ec8a2` | `b530505` |
| Review candidate, recorded as draft [PR #17](https://github.com/VantaxDev/alternpress/pull/17) on Nov 17 | `fix/diagnostics-missing-trees-review` | `6190cfb` | `b530505` |
| Test-only follow-up | `test/diagnostics-multiple-missing-trees-2026-11-18` | `22bb347` | `6190cfb` |

The follow-up exercises all 11 combinations of two or more missing required
trees with 77 additional assertions. It depends on the review candidate's
runtime fix and single-tree regression fixture; it is not a standalone fix
against main. Its recorded targeted run passed 203 checks across three scripts
and 43 PHP syntax checks, not the full suite. PR state and remote CI must be
rechecked before any integration; this inventory records local ancestry only.

For review, choose one missing-tree runtime lineage, then assess the test-only
follow-up. Do not apply both the original and review implementations. The
wrong-type and special-file candidates remain independent work with overlapping
scan-completeness code, not dependencies of this follow-up. Combined regression
coverage and integration authorization are still required; none of these local
references establishes deployment readiness.

## Integrated review history

The combined Markdown changes were merged in PR #13, including list starts
and thematic breaks. PR #14 established GPL-3.0-only for current source with
prior MIT notices retained. PR #15 integrated the table/fence boundary.
Preserve those histories and do not reapply stale alternative implementations.
The table/block follow-up is included with the combined feature integration;
the remaining P3 limits above are deliberate, not undelivered ready code.

## P1 — Diagnostic dot segments before URL aliases (review, Nov26)

New product fix stacked on PR26 `542333e`: normalize absolute/root-relative
URL paths with the existing resolver before comparing installation/canonical
prefixes. A CSS reference `/unused/../blog/media/used.jpg` reaches the local
image in a browser but previously appeared external/missing and left a false
orphan candidate. References that normalize outside an absolute URL alias must
not retain the local image. No network fetch, routing or deletion changes.
The 42-check synthetic regression covers absolute, network-path and root-relative
URLs, interior/current/parent segments, outside-prefix and remote-host controls.
Existing test-only `12e4c87` and CI-only `af17dc5` remain separate and unchanged.
Remaining: parent review/integration of stacked drafts; deliberate Markdown P3
limits and general CSS parsing remain out of scope.

### PR27 correction — Nov26 parent P2 review

Initial head `3d1ef95` is superseded: path validation ran before authority
scope, misreporting malformed external URLs as local missing links. Corrected
resolution skips unmatched host/port first and retains raw prefix checks when
a path cannot normalize; out-of-alias malformed paths remain external. Valid
local dot-segment behavior stays covered. Added24 permanent controls spanning
remote host, network path, wrong port and same-host outside-alias paths.
Original oracle must pass on corrected Git snapshot; owner execution is not
independent closure. Parent re-review remains required. Earlier report/tests
belong to the superseded head; new correction evidence is kept separately.

## P1 — Hidden post attachments falsely accepted by diagnostics (Nov29)

New product fix stacked on independently accepted PR27 `9cee53a`. Public
public_post_asset rejects dot-leading attachment filenames, but diagnostics
accepted an existing `.hidden.png` after its static-file check rejected it.
Now report these broken image/link targets using the existing missing issue,
without changing public routing or MIME policy. Isolated regression compares
the actual public helper with diagnostics, including encoded dots, explicit
and default language, nested installs, ordinary names and draft controls.
Nov27–29 test/docs follow-ups remain preserved separately, not integrated.
Remaining: stacked PR review/integration; MIME validation and slug-length
alignment are separate possible review topics, not fixed here.
PR27 parent acceptance supersedes earlier pending-review notes.

### Local attachment-anchor regression follow-up (Nov30)

Test-only candidate based on PR28 `c42d375`, not another runtime fix. Adds112
checks for Markdown download anchors: hidden, double-dot-leading and encoded
hidden names, visible controls, default/explicit language and root/nested base.
Checks public-helper parity, exact source/URL and missing_link rather than
missing_image classification. Existing image/draft checks remain (182 total).
No MIME/slug policy change; review/integration remains separate.

### Attachment review guide (Dec01)

See [the exact 182-assertion inventory](diagnostics-attachment-review.md) for
PR28 and the Nov30 test-only follow-up, reproduction and explicit limitations.
Documentation only; no runtime, MIME or slug policy changes.

## P2 — Discovery revalidation avoids redundant transfers (Dec01)

Sitemap/robots/llms/JSON-LD endpoints compared If-None-Match as a whole string,
so weak validators and matching validator lists needlessly transferred the
full document. Reuse the existing bounded cache ETag matcher for GET/HEAD;
nonmatching tags still return fresh bytes. No discovery content, indexing or
publication policy change. HTTP regression covers six endpoints, strong/weak/
list/wildcard validators, stale tags and invalid lowercase weak markers.
Based on Dec01 docs1518804 → Nov30 test330d51c → PR28c42d375; those changes
are dependencies, not new runtime improvements. No deployment implied.

### Local discovery regression follow-up (Dec02)

Test-only follow-up on PR29 head `41e6a2b`: stale HEAD requests preserve the
current ETag without a body across all six discovery endpoints. Disabled-index
responses retain X-Robots-Tag on weak GET/HEAD revalidation and stale GETs,
including robots and both language sitemaps. No runtime/policy changes; this
coverage does not claim integration, deployment or broader HTTP conformance.

## P2 — Preserve already-prefixed cover URLs (Dec02)

In nested installations, cover `/blog/media/photo.jpg` became
`/blog/blog/media/photo.jpg`. Match the existing Markdown rewrite's segment-aware
prefix handling in ap_image_url, preserving ordinary root paths, relative post
attachments, @media and absolute HTTP URLs. Test root/nested bases, both
languages, boundary lookalikes, query/fragments and rewrite idempotence.
Based on cron testcc23a01 after PR29; both are pre-existing, not today's fix.


## P2 — Installation-root URLs with a query or fragment

A nested installation rewrote a Markdown link such as `/blog?view=latest`
to `/blog/blog?view=latest`. Compare only the path when deciding whether a
URL already has the installation prefix. Root and nested installs, fragment
links, similarly named paths and query bytes are covered. The same comparison
keeps cover, JSON-LD and trusted CSS paths consistent; the external-resource
policy is unchanged. No site or cache rollout is implied.

## P2 — Parse conditional request tags as quoted values

Cache and discovery responses now treat commas inside quoted entity tags as
data, not separators. A standalone wildcard and normal weak/list matching
still work; malformed fields get the fresh response. Header size remains
bounded at 8192 bytes. Generated tags and content are unchanged.
