<?php
declare(strict_types=1);
define('AP_LIBRARY', true);
require dirname(__DIR__) . '/index.php';
$before = $AP_CONFIG;
$checks = 0;
try {
 foreach (['/blog', '/nested/blog', ''] as $base) {
  $AP_CONFIG['base_path'] = $base;
  foreach (['it', 'en'] as $lang) {
   foreach (['/media/photo.jpg', $base . '/media/photo.jpg', '/blogger/photo.jpg', '/media/photo.jpg?x=1&y=2#cover'] as $path) {
    $expected = $base !== '' && $path !== $base && !str_starts_with($path, $base . '/') ? $base . $path : $path;
    $actual = ap_image_url($path, $lang, 'sample');
    if ($actual !== $expected) throw new RuntimeException("$base $path expected $expected got $actual");
    if (ap_image_url($actual, $lang, 'sample') !== $expected) throw new RuntimeException('root URL rewrite is not idempotent');
    $checks += 2;
   }
   foreach (['https://cdn.example.test/photo.jpg', 'HTTP://cdn.example.test/photo.jpg'] as $url) {
    if (ap_image_url($url, $lang, 'sample') !== $url) throw new RuntimeException('absolute URL changed');
    $checks++;
   }
   if (ap_image_url('cover photo.jpg', $lang, 'sample') !== $base . '/' . $lang . '/post/sample/cover%20photo.jpg') throw new RuntimeException('relative attachment changed');
   $checks++;
   $media = str_repeat('a',32) . '.png';
   if (ap_image_url('@media/' . $media, $lang, 'sample') !== $base . '/media/' . $media) throw new RuntimeException('media shorthand changed');
   $checks++;
  }
 }
 echo "$checks cover URL checks passed.\n";
} finally { $AP_CONFIG = $before; }
