// Run with: node tests/admin-preview-browser.mjs (CHROMIUM may select the binary).
// Exercise the production editor JS in a real browser with controlled responses.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixture = mkdtempSync(join(tmpdir(), 'alternpress-preview-'));
try {
  copyFileSync(new URL('../assets/admin.js', import.meta.url), join(fixture, 'admin.js'));
  const panes = ['it', 'en'].map(lang => `
    <button type="button" data-tab="${lang}">${lang}</button>
    <section data-panel="${lang}">
      <button type="button" data-preview="${lang}" aria-controls="preview-${lang}" aria-expanded="false">Anteprima ↗</button>
      <small role="status" data-preview-status="${lang}"></small>
      <button type="button" data-format="bold" data-language="${lang}">B</button>
      <textarea id="body-${lang}">Original ${lang}</textarea>
      <div id="preview-${lang}" data-preview-panel="${lang}" hidden></div>
    </section>`).join('');
  const page = join(fixture, 'test.html');
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><title>Editor preview regression</title>
  <body data-ui="it" data-endpoint="/admin/?ui=it" data-csrf="synthetic">
    <form data-editor>${panes}<span data-save-status></span></form>
    <pre id="result" data-result="pending"></pre>
    <script src="admin.js"></script>
    <script src="test.js"></script>
  </body>`);
  writeFileSync(join(fixture, 'test.js'), `
    const result = document.getElementById('result');
    const select = (attr, lang) => document.querySelector('[data-' + attr + '="' + lang + '"]');
    const button = lang => select('preview', lang);
    const panel = lang => select('preview-panel', lang);
    const status = lang => select('preview-status', lang);
    const body = lang => document.getElementById('body-' + lang);
    const requests = [];
    const scrolled = [];
    Element.prototype.scrollIntoView = function () { scrolled.push(this.id); };
    // Deliberately ignore abort in the transport: a late response must still
    // be harmless if it was already in flight or had begun decoding.
    window.fetch = (url, args) => new Promise((resolve, reject) => {
      requests.push({url, args, deferJson() {
        let deliver, fail;
        const decoded = new Promise((resolve, reject) => { deliver = resolve; fail = reject; });
        resolve({ok:true, json:() => decoded});
        return {complete(html) { deliver({html}); }, fail() { fail(Error('Malformed JSON')); }};
      }, fail(message) { reject(new Error(message)); }, complete(html, ok = true) {
        resolve({ok, json: async () => ok ? {html} : {error:html}});
      }});
    });
    const tick = () => new Promise(resolve => setTimeout(resolve, 0));
    function edit(lang, value) {
      body(lang).value = value;
      body(lang).dispatchEvent(new Event('input', {bubbles:true}));
    }
    let count = 0;
    function check(value, label) {
      if (!value) throw Error(label);
      count += 1;
    }
    (async () => {
      button('it').click();
      edit('it', 'Latest draft');
      requests[0].complete('<p>Obsolete snapshot</p>');
      await tick();
      check(panel('it').hidden && !panel('it').textContent.includes('Obsolete'), 'editing while loading must not render obsolete Markdown');
      check(requests[0].args.signal.aborted && status('it').textContent.includes('Riapri'), 'editing signals cancellation and explains how to refresh');

      button('it').click();
      check(requests[1].url === '/admin/?ui=it' && requests[1].args.body.get('body') === 'Latest draft'
        && requests[1].args.body.get('csrf') === 'synthetic' && requests[1].args.body.get('action') === 'preview'
        && requests[1].args.credentials === 'same-origin', 'opening again previews only current Markdown through the same endpoint');
      check(!panel('it').hidden && panel('it').getAttribute('aria-busy') === 'true'
        && button('it').getAttribute('aria-expanded') === 'true' && status('it').textContent.includes('Generazione'), 'loading state is visible and accessible');
      button('it').click();
      check(requests[1].args.signal.aborted && panel('it').hidden && button('it').getAttribute('aria-expanded') === 'false', 'the user can close while waiting');
      button('it').click();
      requests[2].complete('<strong>Newest preview</strong>');
      requests[1].complete('<p>Wrong preview</p>');
      await tick();
      check(panel('it').querySelector('strong')?.textContent === 'Newest preview' &&
        !panel('it').hasAttribute('aria-busy') && status('it').textContent === '', 'late results never replace a newer successful preview');

      document.querySelector('[data-language="it"][data-format="bold"]').click();
      check(panel('it').hidden && panel('it').textContent === ''
        && document.querySelector('[data-save-status]').textContent === 'Modifiche non salvate.', 'toolbar edits invalidate the preview and still mark the draft unsaved');
      check(requests.length === 3, 'edits never call the server automatically');

      button('it').click();
      select('tab', 'en').click();
      button('en').click();
      scrolled.length = 0;
      requests[3].complete('<p>Italian</p>');
      await tick();
      check(scrolled.length === 0 && panel('it').textContent === 'Italian'
        && panel('en').getAttribute('aria-busy') === 'true', 'other-language responses do not move the viewport or disturb the active preview');
      requests[4].complete('Try again', false);
      await tick();
      check(panel('en').hidden && status('en').textContent === 'Try again' &&
        button('en').getAttribute('aria-expanded') === 'false', 'errors stay visible and allow a one-click retry');
      button('en').click();
      requests[5].complete('<p>English</p>');
      await tick();
      check(!panel('en').hidden && panel('en').textContent === 'English' && panel('it').textContent === 'Italian', 'retry succeeds without changing the other language');
      button('en').click();
      check(panel('en').hidden && panel('en').textContent === '' && status('en').textContent === '', 'closing a finished preview leaves no stale content');
      // An obsolete failure must not close a newer in-flight preview.
      button('en').click();
      edit('en', 'Current English');
      button('en').click();
      requests[6].fail('Obsolete transport error');
      await tick();
      check(!panel('en').hidden && panel('en').getAttribute('aria-busy') === 'true'
        && status('en').textContent.includes('Generazione'), 'obsolete transport failures leave the newer request loading');
      requests[7].complete('<p>Current English</p>');
      await tick();
      check(panel('en').textContent === 'Current English' && status('en').textContent === '',
        'newer request succeeds after obsolete transport failure');
      button('en').click();
      button('en').click();
      edit('en', 'Edited after request');
      requests[8].complete('Obsolete endpoint error', false);
      await tick();
      check(panel('en').hidden && status('en').textContent.includes('Riapri')
        && !panel('en').hasAttribute('aria-busy'), 'obsolete endpoint failures preserve the stale-preview notice');

      // A programmatic value change without an input event is guarded too.
      button('en').click();
      body('en').value = 'Programmatically changed';
      requests[9].complete('<p>Outdated programmatic snapshot</p>');
      await tick();
      check(panel('en').hidden && panel('en').textContent === ''
        && status('en').textContent.includes('Riapri'), 'snapshot guard rejects changes without an input event');
      check(panel('it').textContent === 'Italian', 'race handling preserves the other translation');
      // Fetch may resolve before decoding finishes; abort alone cannot guard this gap.
      button('en').click();
      const obsoleteJson = requests[10].deferJson();
      await tick();
      edit('en', 'Draft during decoding');
      button('en').click();
      requests[11].complete('<p>Decoded current draft</p>');
      await tick();
      obsoleteJson.complete('<p>Obsolete decoded draft</p>');
      await tick();
      check(panel('en').textContent === 'Decoded current draft' && status('en').textContent === ''
        && !panel('en').hasAttribute('aria-busy'), 'late JSON success cannot replace a newer completed preview');

      button('en').click();
      button('en').click();
      const closedJson = requests[12].deferJson();
      await tick();
      button('en').click();
      closedJson.fail();
      await tick();
      check(panel('en').hidden && panel('en').textContent === '' && status('en').textContent === ''
        && button('en').getAttribute('aria-expanded') === 'false', 'late JSON failure after closing stays silent');

      button('en').click();
      const invalidJson = requests[13].deferJson();
      await tick();
      invalidJson.fail();
      await tick();
      check(panel('en').hidden && status('en').textContent.includes('Risposta non valida')
        && !panel('en').hasAttribute('aria-busy'), 'current JSON failure announces an error and clears loading');
      button('en').click();
      requests[14].complete('<p>Recovered after invalid JSON</p>');
      await tick();
      check(panel('en').textContent === 'Recovered after invalid JSON' && status('en').textContent === ''
        && panel('it').textContent === 'Italian', 'retry after JSON failure preserves the other translation');
      // Editing the hidden translation must not cancel the active language.
      button('en').click();
      button('en').click();
      edit('it', 'Updated hidden Italian');
      check(panel('it').hidden && status('it').textContent.includes('Riapri')
        && !requests[15].args.signal.aborted && panel('en').getAttribute('aria-busy') === 'true',
        'editing a hidden translation leaves the active request pending');
      requests[15].complete('<p>English after Italian edit</p>');
      await tick();
      check(panel('en').textContent === 'English after Italian edit' && status('en').textContent === ''
        && panel('it').hidden && status('it').textContent.includes('Riapri'),
        'active response preserves the other translation stale notice');
      select('tab', 'it').click();
      button('it').click();
      check(requests[16].args.body.get('body') === 'Updated hidden Italian'
        && !requests[15].args.signal.aborted, 'reopening the other translation uses its own current draft');
      requests[16].complete('<p>Updated Italian</p>');
      await tick();
      check(panel('it').textContent === 'Updated Italian' && status('it').textContent === ''
        && panel('en').textContent === 'English after Italian edit',
        'refreshing the other translation preserves the completed active preview');
      // Identical text still belongs to different requests after close/reopen.
      button('it').click();
      button('it').click();
      const closedSameText = requests[17].deferJson();
      await tick();
      button('it').click();
      button('it').click();
      scrolled.length = 0;
      closedSameText.complete('<p>Closed identical snapshot</p>');
      await tick();
      check(requests[17].args.signal.aborted && !requests[18].args.signal.aborted
        && requests[17].args.body.get('body') === requests[18].args.body.get('body')
        && !panel('it').hidden && panel('it').getAttribute('aria-busy') === 'true'
        && status('it').textContent.includes('Generazione') && panel('it').textContent === '',
        'closed identical snapshot cannot complete a reopened pending preview');
      check(scrolled.length === 0 && button('it').getAttribute('aria-expanded') === 'true',
        'obsolete identical snapshot neither scrolls nor collapses the reopened preview');
      requests[18].complete('<p>Reopened identical snapshot</p>');
      await tick();
      check(panel('it').textContent === 'Reopened identical snapshot'
        && !panel('it').hasAttribute('aria-busy') && status('it').textContent === ''
        && scrolled.length === 1 && scrolled[0] === 'preview-it'
        && panel('en').textContent === 'English after Italian edit',
        'reopened request completes once and preserves the other translation');
      // A stale decoding failure must not clear a replacement with identical text.
      button('it').click();
      button('it').click();
      const failedSameText = requests[19].deferJson();
      await tick();
      button('it').click();
      button('it').click();
      scrolled.length = 0;
      failedSameText.fail();
      await tick();
      check(requests[19].args.signal.aborted && !requests[20].args.signal.aborted
        && requests[19].args.body.get('body') === requests[20].args.body.get('body')
        && !panel('it').hidden && panel('it').getAttribute('aria-busy') === 'true'
        && status('it').textContent.includes('Generazione'),
        'obsolete identical snapshot JSON failure leaves replacement loading');
      check(panel('it').textContent === '' && scrolled.length === 0
        && button('it').getAttribute('aria-expanded') === 'true'
        && panel('en').textContent === 'English after Italian edit',
        'obsolete identical snapshot failure neither scrolls nor disturbs either translation');
      requests[20].complete('<p>Recovered replacement snapshot</p>');
      await tick();
      check(panel('it').textContent === 'Recovered replacement snapshot'
        && !panel('it').hasAttribute('aria-busy') && status('it').textContent === ''
        && scrolled.length === 1 && scrolled[0] === 'preview-it',
        'replacement succeeds after an obsolete identical snapshot decoding failure');
      // An empty draft is valid: an empty rendered result is not a request error.
      edit('it', '');
      const emptyRequest = requests.length;
      button('it').click();
      check(requests.length === emptyRequest + 1
        && requests[emptyRequest].args.body.get('body') === ''
        && panel('it').getAttribute('aria-busy') === 'true',
        'empty draft sends an explicit empty body and enters loading');
      scrolled.length = 0;
      requests[emptyRequest].complete('');
      await tick();
      check(!panel('it').hidden && panel('it').innerHTML === ''
        && !panel('it').hasAttribute('aria-busy') && status('it').textContent === ''
        && button('it').getAttribute('aria-expanded') === 'true'
        && scrolled.length === 1 && scrolled[0] === 'preview-it',
        'empty HTML is a completed open preview rather than an error');
      button('it').click();
      check(panel('it').hidden && button('it').getAttribute('aria-expanded') === 'false'
        && requests.length === emptyRequest + 1 && status('it').textContent === '',
        'closing an empty completed preview does not request another render');
      edit('it', 'Text after empty preview');
      button('it').click();
      requests[emptyRequest + 1].complete('<p>Text after empty preview</p>');
      await tick();
      check(panel('it').textContent === 'Text after empty preview'
        && requests[emptyRequest + 1].args.body.get('body') === 'Text after empty preview'
        && status('it').textContent === '' && !panel('it').hasAttribute('aria-busy')
        && panel('en').textContent === 'English after Italian edit',
        'editing after an empty preview renders fresh text without disturbing the other language');
      result.textContent = count + ' browser checks passed';
      result.dataset.result = 'pass';
    })().catch(error => {
      result.textContent = error.message;
      result.dataset.result = 'fail';
    });
  `);
  const html = execFileSync(process.env.CHROMIUM || 'chromium', [
    '--headless', '--disable-background-networking', '--no-first-run',
    '--user-data-dir=' + join(fixture, 'profile'), '--virtual-time-budget=3500',
    '--dump-dom', pathToFileURL(page).href,
  ], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'ignore'] });
  const report = html.match(/<pre id="result" data-result="([^"]+)">([^<]*)<\/pre>/);
  if (report?.[1] !== 'pass') throw Error(report?.[2] || 'Chromium did not finish the regression');
  console.log(report[2]);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
