<?php
$makePlaceholder = static function (int $w, int $h, string $label): string {
  $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' . $w . '" height="' . $h . '" viewBox="0 0 ' . $w . ' ' . $h . '">'
    . '<rect width="100%" height="100%" fill="#D9D9D9"/>'
    . '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#1A1D20" fill-opacity="0.55" font-family="sans-serif" font-size="16" font-weight="700">' . $label . '</text>'
    . '</svg>';
  return 'data:image/svg+xml;charset=UTF-8,' . rawurlencode($svg);
};

$palette = ['yellow', 'green', 'red', 'purple', 'blue'];
$positionMap = [
  'top'    => 'center 20%',
  'center' => 'center 55%',
  'bottom' => 'center 80%',
];
$items = [];

if ($block->schede()->isNotEmpty()) {
  foreach ($block->schede()->toStructure()->limit(3) as $idx => $entry) {
    $rawColor = strtolower(trim((string)$entry->colore()->or('auto')->value()));
    if ($rawColor === 'none') {
      $tint = 'none';
    } elseif (in_array($rawColor, $palette, true)) {
      $tint = $rawColor;
    } else {
      $tint = $palette[$idx % count($palette)];
    }

    $rawPos = strtolower(trim((string)$entry->posizione()->or('top')->value()));
    $objectPosition = $positionMap[$rawPos] ?? 'center 20%';

    $items[] = [
      'subtitle'       => $entry->sottotitolo()->value(),
      'file'           => $entry->immagine()->toFile(),
      'tint'           => $tint,
      'objectPosition' => $objectPosition,
      'text'           => $entry->testo()->value(),
      'placeholder'    => $makePlaceholder(320, 320, 'Foto 0' . ($idx + 1)),
    ];
  }
}

// Retrocompatibilità con eventuali blocchi salvati con i vecchi campi item1..item3
if (empty($items)) {
  for ($i = 1; $i <= 3; $i++) {
    $sub  = $block->content()->get('item' . $i . 'subtitle')->value();
    $file = $block->content()->get('item' . $i . 'image')->toFile();
    $txt  = $block->content()->get('item' . $i . 'text')->value();
    if ($sub !== '' || $file !== null || $txt !== '') {
      $items[] = [
        'subtitle'    => $sub,
        'file'        => $file,
        'tint'        => $palette[($i - 1) % count($palette)],
        'text'        => $txt,
        'placeholder' => $makePlaceholder(320, 320, 'Foto 0' . $i),
      ];
    }
  }
}
?>
<?php if (!empty($items)): ?>
<?php $count = count($items); ?>
<div class="block-references" data-count="<?= $count ?>" style="--references-count: <?= $count ?>;">
  <div class="block-references__list">
    <?php foreach ($items as $idx => $item): ?>
      <?php
      $file = $item['file'];
      $src  = $file ? $file->url() : $item['placeholder'];
      $alt  = $file
        ? $file->alt()->or($item['subtitle'])->or('Figura di riferimento ' . ($idx + 1))->value()
        : ($item['subtitle'] ?: 'Figura di riferimento ' . ($idx + 1));
      $tint = $item['tint'] ?? 'none';
      $objectPosition = $item['objectPosition'] ?? 'center 20%';
      ?>
      <article class="block-references__item<?= $tint !== 'none' ? ' block-references__item--tint-' . esc($tint) : '' ?>">
        <?php if ($item['subtitle'] !== ''): ?>
          <h3 class="block-references__subtitle sottotitoli-2"><?= esc($item['subtitle']) ?></h3>
        <?php endif ?>

        <div class="block-references__media">
          <img
            class="block-references__img"
            src="<?= esc($src) ?>"
            alt="<?= esc($alt) ?>"
            style="object-position: <?= esc($objectPosition) ?>;"
            loading="lazy"
          >
          <?php if ($tint !== 'none'): ?>
            <span class="block-references__tint" aria-hidden="true"></span>
          <?php endif ?>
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
<?php endif ?>
