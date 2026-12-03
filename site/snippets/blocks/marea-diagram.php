<?php
$renderArrow = static function (): string {
  return '<span class="block-diagram__arrow" aria-hidden="true">'
    . '<svg width="30" height="14" viewBox="0 0 30 14" fill="none" xmlns="http://www.w3.org/2000/svg">'
    . '<line x1="0" y1="7" x2="28" y2="7" stroke="#1A1D20" stroke-width="1.5"/>'
    . '<polyline points="22,1.5 28.5,7 22,12.5" stroke="#1A1D20" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    . '</svg>'
    . '</span>';
};

// Costellazione organica di pallini colorati aderenti al bordo del cerchio finale (120x120)
$burstDots = [
  ['x' => 48,  'y' => 56,  's' => 11, 'c' => 'yellow'],
  ['x' => 56,  'y' => 46,  's' => 22, 'c' => 'purple'],
  ['x' => 64,  'y' => 36,  's' => 13, 'c' => 'yellow'],
  ['x' => 84,  'y' => 54,  's' => 24, 'c' => 'red'],
  ['x' => 94,  'y' => 38,  's' => 14, 'c' => 'red'],
  ['x' => 104, 'y' => 48,  's' => 18, 'c' => 'blue'],
  ['x' => 110, 'y' => 34,  's' => 13, 'c' => 'green'],
  ['x' => 120, 'y' => 26,  's' => 22, 'c' => 'yellow'],
  ['x' => 128, 'y' => 48,  's' => 15, 'c' => 'blue'],
  ['x' => 138, 'y' => 46,  's' => 20, 'c' => 'yellow'],
  ['x' => 132, 'y' => 62,  's' => 14, 'c' => 'purple'],
  ['x' => 142, 'y' => 62,  's' => 20, 'c' => 'blue'],
  ['x' => 140, 'y' => 78,  's' => 15, 'c' => 'red'],
  ['x' => 154, 'y' => 94,  's' => 19, 'c' => 'green'],
  ['x' => 34,  'y' => 72,  's' => 14, 'c' => 'blue'],
  ['x' => 36,  'y' => 144, 's' => 21, 'c' => 'purple'],
  ['x' => 52,  'y' => 148, 's' => 15, 'c' => 'blue'],
  ['x' => 68,  'y' => 154, 's' => 14, 'c' => 'red'],
  ['x' => 74,  'y' => 164, 's' => 19, 'c' => 'yellow'],
  ['x' => 64,  'y' => 172, 's' => 23, 'c' => 'blue'],
  ['x' => 84,  'y' => 180, 's' => 15, 'c' => 'purple'],
  ['x' => 98,  'y' => 168, 's' => 24, 'c' => 'green'],
  ['x' => 114, 'y' => 180, 's' => 20, 'c' => 'red'],
  ['x' => 126, 'y' => 150, 's' => 15, 'c' => 'blue'],
  ['x' => 138, 'y' => 146, 's' => 22, 'c' => 'purple'],
];

$validColors = ['yellow', 'green', 'red', 'purple', 'blue'];
$nodes = [];

if ($block->nodes()->isNotEmpty()) {
  foreach ($block->nodes()->toStructure() as $item) {
    $type = $item->type()->or('white')->value();
    if (!in_array($type, ['white', 'color', 'cluster', 'finale'], true)) {
      $type = 'white';
    }

    if ($type === 'cluster') {
      $layers = [];
      $layerMap = [
        'green'  => $item->layerGreen()->value(),
        'yellow' => $item->layerYellow()->value(),
        'purple' => $item->layerPurple()->value(),
        'red'    => $item->layerRed()->value(),
        'blue'   => $item->layerBlue()->value(),
      ];
      foreach ($layerMap as $c => $lbl) {
        if (trim((string)$lbl) !== '') {
          $layers[$c] = (string)$lbl;
        }
      }
      if (!empty($layers)) {
        $nodes[] = [
          'type'   => 'cluster',
          'layers' => $layers,
        ];
      }
    } else {
      $color = $item->color()->or('yellow')->value();
      if (!in_array($color, $validColors, true)) {
        $color = 'yellow';
      }
      $nodes[] = [
        'type'  => $type,
        'label' => $item->label()->value(),
        'color' => $color,
      ];
    }
  }
}

// Retrocompatibilità e schema predefinito se non sono stati aggiunti nodi personalizzati
if (empty($nodes)) {
  $nodes = [
    ['type' => 'white', 'label' => $block->step1()->or('STORIA ZERO')->value()],
    ['type' => 'white', 'label' => $block->step2()->or('RACCOLTA DATI')->value()],
    ['type' => 'white', 'label' => $block->step3()->or('32 POSSIBILITÀ NARRATIVE CON 5 LAYER BINARI')->value()],
    [
      'type'   => 'cluster',
      'layers' => [
        'green'  => $block->layerGreen()->or('ANIMALI')->value(),
        'yellow' => $block->layerYellow()->or('AMBIENTAZIONE')->value(),
        'purple' => $block->layerPurple()->or('ESOTERISMO')->value(),
        'red'    => $block->layerRed()->or('EMOZIONI')->value(),
        'blue'   => $block->layerBlue()->or('METEO')->value(),
      ],
    ],
    ['type' => 'white',  'label' => $block->step4()->or('INTERAZIONE SUL SITO')->value()],
    ['type' => 'finale', 'label' => $block->step5()->or('STORIE PARAMETRIZZATE')->value()],
  ];
}

$ariaLabel = $block->ariaLabel()->or('Schema del funzionamento di Marea: dalla Storia Zero alle Storie Parametrizzate')->value();
?>
<div class="block-diagram" data-marea-diagram role="img" aria-label="<?= esc($ariaLabel) ?>">
  <div class="block-diagram__stage" data-diagram-stage>
    <?php foreach ($nodes as $index => $node): ?>
      <?php if ($index > 0): ?>
        <?= $renderArrow() ?>
      <?php endif ?>

      <?php if ($node['type'] === 'cluster'): ?>
        <div class="block-diagram__cluster">
          <?php foreach ($node['layers'] as $layerColor => $layerLabel): ?>
            <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--<?= esc($layerColor) ?>">
              <span class="block-diagram__label"><?= esc($layerLabel) ?></span>
            </div>
          <?php endforeach ?>
        </div>
      <?php elseif ($node['type'] === 'finale'): ?>
        <div class="block-diagram__finale">
          <div class="block-diagram__burst" aria-hidden="true">
            <?php foreach ($burstDots as $dot): ?>
              <span
                class="block-diagram__burst-dot block-diagram__burst-dot--<?= $dot['c'] ?>"
                style="left: <?= $dot['x'] ?>px; top: <?= $dot['y'] ?>px; width: <?= $dot['s'] ?>px; height: <?= $dot['s'] ?>px;"
              ></span>
            <?php endforeach ?>
          </div>
          <div class="block-diagram__circle block-diagram__circle--white block-diagram__circle--finale">
            <span class="block-diagram__label"><?= esc($node['label']) ?></span>
          </div>
        </div>
      <?php elseif ($node['type'] === 'color'): ?>
        <?php $isDense = mb_strlen((string)$node['label'], 'UTF-8') > 24; ?>
        <div class="block-diagram__node block-diagram__circle block-diagram__circle--color block-diagram__circle--<?= esc($node['color']) ?><?= $isDense ? ' block-diagram__circle--dense' : '' ?>">
          <span class="block-diagram__label"><?= esc($node['label']) ?></span>
        </div>
      <?php else: ?>
        <?php $isDense = mb_strlen((string)$node['label'], 'UTF-8') > 24; ?>
        <div class="block-diagram__node block-diagram__circle block-diagram__circle--white<?= $isDense ? ' block-diagram__circle--dense' : '' ?>">
          <span class="block-diagram__label"><?= esc($node['label']) ?></span>
        </div>
      <?php endif ?>
    <?php endforeach ?>
  </div>
</div>
