<?php
$rawHtml = trim($block->text()->value());
$useDropcap = $block->dropcap()->isEmpty() ? true : $block->dropcap()->toBool();

if ($rawHtml !== '' && function_exists('marea_typography')) {
  $rawHtml = marea_typography($rawHtml);
}

if ($rawHtml !== '' && $useDropcap) {
  if (preg_match('/<p\b[^>]*>/i', $rawHtml)) {
    $html = preg_replace(
      '/(<p\b[^>]*>\s*)(\p{L})/u',
      '$1<span class="block-story__dropcap">$2</span>',
      $rawHtml,
      1
    );
  } else {
    $html = preg_replace(
      '/^(\s*)(\p{L})/u',
      '$1<span class="block-story__dropcap">$2</span>',
      $rawHtml,
      1
    );
  }
} else {
  $html = $rawHtml;
}
?>
<?php if ($html !== ''): ?>
<div class="block-story narrative-story">
  <?= $html ?>
</div>
<?php endif ?>
