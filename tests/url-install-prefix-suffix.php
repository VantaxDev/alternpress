<?php
declare(strict_types=1);
define('AP_LIBRARY',true);
require dirname(__DIR__).'/index.php';
$checks=0;
foreach (['','/blog','/area/blog'] as $base) {
    $AP_CONFIG['base_path']=$base;
    $root=$base===''?'/':$base;
    $cases=[
        [$root.'?lang=it&mode=list',$root.'?lang=it&mode=list'],
        [$root.'#sommario',$root.'#sommario'],
        [$root.'?lang=en#sommario',$root.'?lang=en#sommario'],
        [$base.'/media/photo.jpg?v=2#crop',$base.'/media/photo.jpg?v=2#crop'],
        ['/media/photo.jpg?v=2#crop',$base.'/media/photo.jpg?v=2#crop'],
        ['/blogger/gallery?view=2',$base.'/blogger/gallery?view=2'],
    ];
    foreach ($cases as [$url,$expected]) {
        $mark='[Pagina]('.$url.')';
        $html=markdown_html($md,$mark);
        if (!str_contains($html,'href="'.h($expected).'"')) {
            throw new RuntimeException("Rendered link: $url should be $expected, saw $html");
        }
        $checks++;
        if (ap_image_url($url,'it','sample')!==$expected) throw new RuntimeException("Cover: $url not $expected");
        $checks++;
        $AP_CONFIG['custom_css']='a{background:url("'.$url.'")}';
        if (ap_custom_css()!=='a{background:url("'.$expected.'")}') throw new RuntimeException("CSS: $url not $expected");
        $checks++;
    }
    $AP_CONFIG['site_url']='https://canonical.example.invalid/site';
    $nodes=ap_discovery_document_nodes([
        'url'=>'https://canonical.example.invalid/site/it/post/sample','language'=>'it',
        'title'=>'Sample','description'=>'','date'=>null,'modified'=>null,'id'=>'sample',
        'path'=>'/post/sample','cover'=>$root.'?asset=cover#crop','tags'=>[],
    ]);
    if (($nodes[1]['image']??null)!=='https://canonical.example.invalid/site/?asset=cover#crop') {
        throw new RuntimeException("Canonical image repeats $base");
    }
    $checks++;
    $AP_CONFIG['custom_css']='a{background:url("//cdn.example.test/asset?ok=1#crop")}';
    if (ap_custom_css()!==$AP_CONFIG['custom_css']) throw new RuntimeException('Network-path CSS was rewritten');
    $checks++;
}
echo "$checks rendered link, cover and CSS checks passed.
";
