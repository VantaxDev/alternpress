# Editor preview review

## Scope and lineage

This guide describes the PR #33 preview-freshness candidate and the additional
race assertions on local test commit `3e1bf1a` (based on `3853a9c`), decoding
coverage from `0585d5b`, and the subsequent language-isolation checks. No
candidate is integrated in main merely because these checks pass. Preserve the
separate review branches; this guide changes no runtime behavior.

## Focused reproduction

Use a disposable source copy: the HTTP script creates synthetic credentials,
drafts and archives and runs a PHP development server on loopback. Do not point
these tests at a deployed site. Required tools are Node.js, Chromium (override
its executable with `CHROMIUM`), Python 3, PHP CLI with the repository-required
extensions including GD/mbstring, and the archive utilities used by the HTTP
fixture. No npm or pip dependencies are needed.

From the copied repository root, run with failure propagation:

```bash
set -euo pipefail
node --check assets/admin.js
node --check tests/admin-preview-browser.mjs
node tests/admin-preview-browser.mjs
python3 tests/security-http.py
php -l admin/index.php
git diff --check
```

Expected fixture totals at this source: **35 browser assertions** and **35 HTTP
security assertions**. The latter is a broader security script, not 35 preview
assertions. A nonzero exit or missing browser pass marker is a failure; the
browser runner has a 30-second process timeout and a virtual-time budget.

## Browser assertion inventory

`tests/admin-preview-browser.mjs` loads the production `assets/admin.js` into a
synthetic two-language page. Its mocked fetch deliberately ignores cancellation
so late deliveries exercise the request/snapshot guards rather than relying on
transport abort behavior.

1. Editing while loading rejects obsolete rendered Markdown.
2. Editing aborts the request and announces how to refresh.
3. Reopening sends current text, action and CSRF through the same endpoint with
   same-origin credentials.
4. Loading exposes the panel, busy state, expanded state and status text.
5. Closing while loading aborts and collapses the panel.
6. A late success cannot replace a newer completed preview.
7. Toolbar edits invalidate content and mark the draft unsaved.
8. Edits do not automatically send a preview request.
9. A hidden translation response neither scrolls nor disturbs the active load.
10. Endpoint errors hide the panel, announce the error and permit retry.
11. Retry succeeds without changing the other translation.
12. Closing a completed preview clears content and status.
13. An obsolete transport failure cannot interrupt a newer pending request.
14. That newer request can subsequently succeed.
15. An obsolete endpoint failure preserves the stale-preview notice.
16. A silent programmatic textarea change rejects the old snapshot even without
    an input event.
17. Race handling leaves the other translation's rendered content intact.

18. Late JSON decoding success cannot replace a newer completed preview.
19. Late JSON decoding failure after closing leaves the panel closed and silent.
20. A current JSON decoding failure announces an error and clears loading.
21. Retrying that failure succeeds without disturbing the other translation.

22. Editing a hidden translation leaves the active translation request pending.
23. Its response preserves the hidden translation's stale-preview notice.
24. Reopening the hidden translation sends its own current draft.
25. Refreshing it preserves the other completed preview.

26. Closing and reopening with identical text rejects an old decoded response
    while the replacement request is still loading.
27. That obsolete response neither scrolls nor collapses the reopened preview.
28. The replacement completes, scrolls once and preserves the other translation.

29. A late decoding failure for an identical closed snapshot leaves the
    replacement request loading, without aborting it.
30. That failure neither scrolls nor disturbs either translation.
31. The replacement succeeds and scrolls once after the obsolete failure.

32. An empty draft sends an explicit empty body and exposes loading.
33. Empty HTML completes successfully, leaving an open, non-busy empty panel.
34. Closing that empty preview does not send another render request.
35. A subsequent edit renders fresh text and preserves the other translation.

The close/reopen case deliberately keeps the snapshot unchanged to verify request
identity independently of text comparison.

The language-isolation cases exercise independent per-language request ownership
while one translation is edited in the background.

The decoding cases use a separately controlled JSON promise after fetch resolves;
they cover the response-body phase independently of transport cancellation.

## HTTP boundary and limitations

`tests/security-http.py` checks authenticated editor markup for per-language
preview controls/status/panels, malformed preview array input (422 without PHP
diagnostics), and the actual preview endpoint's HTML/unsafe-link escaping.
Other assertions cover general authentication, cookies, CSP, upload and restore
behavior. The development router models private-path protection; it does not
verify a production Apache configuration.

The browser fixture mocks the server; the HTTP fixture does not execute editor
JavaScript. Passing both is complementary coverage, not an end-to-end live
browser test. Synthetic `scrollIntoView` records calls, not actual viewport
movement. Neither script establishes screen-reader usability, layout/mobile
quality, real-network cancellation, all browser engines, or save/publication
behavior for every edit sequence. This focused command is not the full suite.
The current CI loops over PHP/Python fixtures only: it does not automatically
run this `.mjs` browser fixture or install Chromium. Recheck CI separately; a
local pass neither proves remote CI nor authorizes merge or deployment.
