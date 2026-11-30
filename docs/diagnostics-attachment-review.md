# Hidden attachment diagnostic review

Local review lineage, not integrated or deployed: runtime candidate PR28
`c42d375`, followed by test-only `330d51c`. Apply the runtime change once;
the test follow-up is not an alternative implementation. PR27 `9cee53a`
is an ancestor. Remote PR state and CI are not established by this document.

## Reproduce offline

Run `php tests/diagnostics-hidden-attachments.php` from the checkout using
PHP with the repository-required extensions (including GD and mbstring).
The CLI fixture copies bootstrap modules into a disposable temporary tree,
loads the actual `public_post_asset` helper and calls diagnostics directly.
It makes no HTTP requests and removes its fixture in `finally`.
Expected result on this lineage: **182 hidden attachment checks passed**.
Also run the other `tests/diagnostics*.php`, `tests/security-public.php` and
`tests/publication.php` scripts before reviewing overlapping resolver changes.

## Exact assertion inventory

| Group | Cases and assertions | Count |
| --- | --- | ---: |
| Literal image names | Four names × helper oracle, four route/base combinations (3 assertions for visible, 4 for hidden), unchanged bytes | 64 |
| Download anchors | Six names × four route/base combinations (4 assertions for visible, 5 for hidden) | 112 |
| Encoded hidden images | Lower/uppercase `%2e` × helper rejection and diagnostic missing count | 4 |
| Draft control | Visible attachment rejected by helper and diagnostics | 2 |
| Total | Assertions, not independent URLs or test scripts | 182 |

Literal names are `.hidden.png`, `..hidden.png`, `photo.png`, and
`photo.extra.png`; anchors add `%2ehidden.png` and `%2Ehidden.png`.
Route/base combinations are default language `/post/target/` and explicit
Italian `/it/post/target/`, each with empty base or `/installed`.
This does not test an English attachment destination.

Missing images use `missing_image`; anchors use `missing_link` and explicitly
exclude `missing_image`. Both increment the `missing_links` summary counter.
Hidden literal images and hidden anchors retain exact source path and URL.
Encoded-image controls only check the helper and summary count, not issue detail.

## Boundaries

The helper decodes the filename and checks its name, publication and filesystem
path. It is not an HTTP response or MIME-content oracle. Fixture attachments
contain a tiny PNG, but no MIME validation change is established here. No
slug-length alignment, double-encoding policy, symlink matrix, live routing,
updater, production probe or release readiness is claimed. Diagnostics does
not delete attachments. Broader URL/path coverage lives in separate fixtures.
