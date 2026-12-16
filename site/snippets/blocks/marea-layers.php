<?php
$layers = [
  [
    'key'   => 'emozioni',
    'color' => '#FF6666',
    'label' => $block->label1()->or('EMOZIONI')->value(),
  ],
  [
    'key'   => 'ambientazione',
    'color' => '#FFF176',
    'label' => $block->label2()->or('AMBIENTAZIONE')->value(),
  ],
  [
    'key'   => 'animali',
    'color' => '#83E6A0',
    'label' => $block->label3()->or('ANIMALI')->value(),
  ],
  [
    'key'   => 'meteo',
    'color' => '#80BFFF',
    'label' => $block->label4()->or('METEO')->value(),
  ],
  [
    'key'   => 'esoterismo',
    'color' => '#C49AFF',
    'label' => $block->label5()->or('ESOTERISMO')->value(),
  ],
];

// Se la pagina contiene file .md binari della storia, attiva e mostra solo i layer effettivamente presenti
$binaryKeys = [];
foreach ($page->files()->filterBy('extension', 'md') as $mdFile) {
  $name = trim((string)$mdFile->name());
  if (preg_match('/^[01]{1,5}$/', $name)) {
    $binaryKeys[] = str_pad($name, 5, '0', STR_PAD_RIGHT);
  }
}

if (!empty($binaryKeys)) {
  $availableBits = [false, false, false, false, false];
  foreach ($binaryKeys as $binKey) {
    for ($i = 0; $i < 5; $i++) {
      if ($binKey[$i] === '1') {
        $availableBits[$i] = true;
      }
    }
  }

  $layers = array_values(array_filter(
    $layers,
    static fn(array $layer, int $idx): bool => $availableBits[$idx] ?? false,
    ARRAY_FILTER_USE_BOTH
  ));
}
?>
<?php if (!empty($layers)): ?>
<div class="block-layers" role="group" aria-label="Layer narrativi interattivi">
  <button
    type="button"
    class="block-layers__toggle"
    aria-expanded="false"
    aria-label="Mostra o nascondi i layer narrativi"
    data-layers-toggle
  ></button>
  <div class="block-layers__list" data-layers-list>
    <?php foreach ($layers as $layer): ?>
      <div
        class="block-layers__item"
        data-layer="<?= esc($layer['key']) ?>"
        style="--layer-color: <?= esc($layer['color']) ?>;"
      >
        <span class="block-layers__label" aria-hidden="true"><?= esc($layer['label']) ?></span>
        <button
          type="button"
          class="block-layers__dot"
          aria-pressed="false"
          aria-label="<?= esc($layer['label']) ?>"
        ></button>
      </div>
    <?php endforeach ?>
  </div>
</div>
<?php endif ?>
