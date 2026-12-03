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
?>
<div class="block-layers" role="group" aria-label="Layer narrativi interattivi">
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
