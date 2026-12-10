<?php
$useDropcap = $block->dropcap()->isEmpty() ? true : $block->dropcap()->toBool();

$applyDropcap = static function (string $html, bool $enabled): string {
  if ($html === '' || !$enabled) {
    return $html;
  }
  if (preg_match('/<p\b[^>]*>/i', $html)) {
    return preg_replace(
      '/(<p\b[^>]*>\s*)(\p{L})/u',
      '$1<span class="block-story__dropcap">$2</span>',
      $html,
      1
    );
  }
  return preg_replace(
    '/^(\s*)(\p{L})/u',
    '$1<span class="block-story__dropcap">$2</span>',
    $html,
    1
  );
};

$formatStoryHtml = static function (string $html): string {
  $html = trim($html);
  if ($html !== '' && function_exists('marea_typography')) {
    $html = marea_typography($html);
  }
  return $html;
};

// Raccoglie i file .md binari dal campo del blocco oppure automaticamente dai File della pagina
$mdFiles = $block->storyFiles()->toFiles()->filterBy('extension', 'md');
if ($mdFiles->isEmpty()) {
  $mdFiles = $page->files()->filterBy('extension', 'md');
}

$versions = [];
foreach ($mdFiles as $mdFile) {
  $name = trim((string)$mdFile->name());
  if (!preg_match('/^[01]{1,5}$/', $name)) {
    continue;
  }
  $key = str_pad($name, 5, '0', STR_PAD_RIGHT);
  $rawMd = trim((string)$mdFile->read());
  if ($rawMd === '') {
    continue;
  }
  $parsedHtml = $kirby->markdown($rawMd);
  $versions[$key] = $formatStoryHtml($parsedHtml);
}

// Fallback Storia Zero dal campo testo del blocco se 00000.md non è presente
$fallbackRaw = trim((string)$block->text()->value());
if (!isset($versions['00000']) && $fallbackRaw !== '') {
  $versions['00000'] = $formatStoryHtml($fallbackRaw);
}

ksort($versions);

$initialKey = isset($versions['00000'])
  ? '00000'
  : (array_key_first($versions) ?? '');

$initialHtml = $initialKey !== ''
  ? $applyDropcap($versions[$initialKey], $useDropcap)
  : '';
?>
<?php if ($initialHtml !== ''): ?>
<div
  class="block-story narrative-story"
  data-marea-story
  data-story-current="<?= esc($initialKey) ?>"
  data-story-dropcap="<?= $useDropcap ? 'true' : 'false' ?>"
>
  <div class="block-story__content" data-story-content>
    <?= $initialHtml ?>
  </div>
  <?php if (count($versions) > 1): ?>
    <script type="application/json" data-story-versions><?= json_encode($versions, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
  <?php endif ?>
</div>
<?php endif ?>
