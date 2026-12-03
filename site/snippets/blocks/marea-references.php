<?php
$makePlaceholder = static function (int $w, int $h, string $label): string {
  $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' . $w . '" height="' . $h . '" viewBox="0 0 ' . $w . ' ' . $h . '">'
    . '<rect width="100%" height="100%" fill="#D9D9D9"/>'
    . '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#1A1D20" fill-opacity="0.55" font-family="sans-serif" font-size="16" font-weight="700">' . $label . '</text>'
    . '</svg>';
  return 'data:image/svg+xml;charset=UTF-8,' . rawurlencode($svg);
};

$items = [
  [
    'subtitle'     => $block->item1Subtitle()->value(),
    'file'         => $block->item1Image()->toFile(),
    'text'         => $block->item1Text()->value(),
    'placeholder'  => $makePlaceholder(230, 299, 'Foto 01'),
    'defaultRatio' => round(230 / 299, 4),
  ],
  [
    'subtitle'     => $block->item2Subtitle()->value(),
    'file'         => $block->item2Image()->toFile(),
    'text'         => $block->item2Text()->value(),
    'placeholder'  => $makePlaceholder(280, 299, 'Foto 02'),
    'defaultRatio' => round(280 / 299, 4),
  ],
  [
    'subtitle'     => $block->item3Subtitle()->value(),
    'file'         => $block->item3Image()->toFile(),
    'text'         => $block->item3Text()->value(),
    'placeholder'  => $makePlaceholder(210, 299, 'Foto 03'),
    'defaultRatio' => round(210 / 299, 4),
  ],
];
?>
<div class="block-references">
  <div class="block-references__list">
    <?php foreach ($items as $idx => $item): ?>
      <?php
      $file  = $item['file'];
      $src   = $file ? $file->url() : $item['placeholder'];
      $alt   = $file
        ? $file->alt()->or($item['subtitle'])->or('Figura di riferimento ' . ($idx + 1))->value()
        : ($item['subtitle'] ?: 'Figura di riferimento ' . ($idx + 1));
      $ratio = ($file && $file->height() > 0)
        ? round($file->width() / $file->height(), 4)
        : $item['defaultRatio'];
      $ratio = max(0.4, min(2.5, (float)$ratio));
      ?>
      <article class="block-references__item" style="--ref-ratio: <?= $ratio ?>;">
        <?php if ($item['subtitle'] !== ''): ?>
          <h3 class="block-references__subtitle"><?= esc($item['subtitle']) ?></h3>
        <?php endif ?>

        <div class="block-references__media">
          <img
            class="block-references__img"
            src="<?= esc($src) ?>"
            alt="<?= esc($alt) ?>"
            loading="lazy"
          >
        </div>

        <?php if ($item['text'] !== ''): ?>
          <div class="block-references__text">
            <?= function_exists('marea_typography') ? marea_typography($item['text']) : $item['text'] ?>
          </div>
        <?php endif ?>
      </article>
    <?php endforeach ?>
  </div>
</div>
