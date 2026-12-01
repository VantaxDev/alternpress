<?php
declare(strict_types=1);
// Isolated data fixtures; these checks never modify a live installation.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$source = dirname(__DIR__);
$fixture = sys_get_temp_dir() . '/alternpress-discovery-' . bin2hex(random_bytes(6));
mkdir($fixture, 0700);
foreach (['lib', 'cache', 'storage', 'media', 'content/it/home', 'content/en/home', 'content/it/about', 'content/en/about', 'content/it/skills', 'content/en/skills'] as $directory) mkdir($fixture . '/' . $directory, 0700, true);
foreach (['index.php', 'config.php', 'lib/bootstrap.php', 'lib/languages.php', 'lib/publication.php', 'lib/update-health.php', 'lib/update-release.php', 'lib/Parsedown.php', 'lib/discovery.php', 'lib/page-cache.php'] as $file) copy($source . '/' . $file, $fixture . '/' . $file);
file_put_contents($fixture . '/config.local.php', "<?php return " . var_export([
    'name' => 'Discovery fixture',
    'origin' => 'https://origin.example',
    'site_url' => 'https://canonical.example/blog',
    'base_path' => '/installed',
    'email' => 'private-settings@example.invalid',
    'legal' => 'PRIVATE-LEGAL-CONFIGURATION',
], true) . ';');
define('AP_LIBRARY', true);
require $fixture . '/index.php';
copy($source . '/lib/diagnostics.php', $fixture . '/lib/diagnostics.php');
require_once $fixture . '/lib/diagnostics.php';
$checks = 0;
function attachment_check(bool $ok, string $message): void {
    global $checks;
    if (!$ok) throw new RuntimeException($message);
    $checks++;
}
function attachment_remove(string $path): void {
    if (!is_dir($path)) { unlink($path); return; }
    foreach (scandir($path) as $name) if ($name !== '.' && $name !== '..') attachment_remove($path . '/' . $name);
    rmdir($path);
}
try {
    $dir = AP_ROOT . '/content/it/post/target';
    mkdir($dir, 0700, true);
    file_put_contents($dir . '/index.md', "---\nstatus: published\n---\nPost");
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4mQAAAAASUVORK5CYII=');
    foreach (['.hidden.png', '..hidden.png', 'photo.png', 'photo.extra.png'] as $name) {
        file_put_contents($dir . '/' . $name, $png);
        $public = public_post_asset(AP_ROOT . '/content/it', 'target', $name) !== null;
        attachment_check($public === !str_starts_with($name, '.'), 'Public helper oracle: ' . $name);
        foreach (['', '/installed'] as $base) {
            foreach (['/it/post/target/', '/post/target/'] as $route) {
                $url = $base . $route . $name;
                file_put_contents(AP_ROOT . '/content/it/home/index.md', '![image](' . $url . ')');
                $report = ap_diagnostics(['root' => AP_ROOT, 'base_path' => $base]);
                attachment_check($report['complete'], 'Complete fixture');
                attachment_check($report['summary']['missing_links'] === ($public ? 0 : 1), 'Diagnostics follows public helper for ' . $url);
                $issues = array_values(array_filter($report['issues'], static fn($issue) => $issue['code'] === 'missing_image'));
                attachment_check(count($issues) === ($public ? 0 : 1), 'Correct image issue type');
                if (!$public) attachment_check($issues[0]['url'] === $url && $issues[0]['path'] === 'content/it/home/index.md', 'Exact source/URL retained');
            }
        }
        attachment_check(file_get_contents($dir . '/' . $name) === $png, 'Diagnostics never mutates attachment');
    }
    // Anchors use missing_link, not missing_image; keep the public-helper oracle.
    foreach (['.hidden.png', '..hidden.png', '%2ehidden.png', '%2Ehidden.png', 'photo.png', 'photo.extra.png'] as $name) {
        $public = public_post_asset(AP_ROOT . '/content/it', 'target', $name) !== null;
        foreach (['', '/installed'] as $base) {
            foreach (['/it/post/target/', '/post/target/'] as $route) {
                $url = $base . $route . $name;
                file_put_contents(AP_ROOT . '/content/it/home/index.md', '[download](' . $url . ')');
                $report = ap_diagnostics(['root' => AP_ROOT, 'base_path' => $base]);
                attachment_check($report['complete'], 'Anchor inventory complete');
                attachment_check($report['summary']['missing_links'] === ($public ? 0 : 1), 'Anchor matches public helper: ' . $url);
                $issues = array_values(array_filter($report['issues'], static fn($issue) => $issue['code'] === 'missing_link'));
                attachment_check(count($issues) === ($public ? 0 : 1), 'Anchor issue type');
                attachment_check(count(array_filter($report['issues'], static fn($issue) => $issue['code'] === 'missing_image')) === 0, 'Anchor is not an image');
                if (!$public) attachment_check($issues[0]['url'] === $url && $issues[0]['path'] === 'content/it/home/index.md', 'Exact anchor source/URL');
            }
        }
    }
    foreach (['%2ehidden.png', '%2Ehidden.png'] as $encoded) {
        $url = '/it/post/target/' . $encoded;
        attachment_check(public_post_asset(AP_ROOT . '/content/it', 'target', $encoded) === null, 'Public encoded hidden guard');
        file_put_contents(AP_ROOT . '/content/it/home/index.md', '![image](' . $url . ')');
        $report = ap_diagnostics(['root' => AP_ROOT]);
        attachment_check($report['summary']['missing_links'] === 1, 'Encoded hidden name missing');
    }
    file_put_contents($dir . '/index.md', "---\nstatus: draft\n---\nPost");
    file_put_contents(AP_ROOT . '/content/it/home/index.md', '![image](/it/post/target/photo.png)');
    attachment_check(public_post_asset(AP_ROOT . '/content/it', 'target', 'photo.png') === null, 'Draft attachment remains private');
    attachment_check(ap_diagnostics(['root' => AP_ROOT])['summary']['missing_links'] === 1, 'Draft attachment reported missing');
    echo "$checks hidden attachment checks passed.\n";
} finally { attachment_remove($fixture); }
