<?php
$step1       = $block->step1()->or('STORIA ZERO')->value();
$step2       = $block->step2()->or('RACCOLTA DATI')->value();
$step3       = $block->step3()->or('32 POSSIBILITÀ NARRATIVE CON 5 LAYER BINARI')->value();
$layerGreen  = $block->layerGreen()->or('ANIMALI')->value();
$layerYellow = $block->layerYellow()->or('AMBIENTAZIONE')->value();
$layerPurple = $block->layerPurple()->or('ESOTERISMO')->value();
$layerRed    = $block->layerRed()->or('EMOZIONI')->value();
$layerBlue   = $block->layerBlue()->or('METEO')->value();
$step4       = $block->step4()->or('INTERAZIONE SUL SITO')->value();
$step5       = $block->step5()->or('STORIE PARAMETRIZZATE')->value();

$renderArrow = static function (): string {
  return '<span class="block-diagram__arrow" aria-hidden="true">'
    . '<svg width="30" height="14" viewBox="0 0 30 14" fill="none" xmlns="http://www.w3.org/2000/svg">'
    . '<line x1="0" y1="7" x2="28" y2="7" stroke="#1A1D20" stroke-width="1.5"/>'
    . '<polyline points="22,1.5 28.5,7 22,12.5" stroke="#1A1D20" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    . '</svg>'
    . '</span>';
};

// Costellazione organica di pallini colorati ben aderenti al bordo del cerchio "STORIE PARAMETRIZZATE"
// Cerchio 120x120 centrato a (98, 120), raggio 60px (x: 38..158, y: 60..180); testo centrale libero
$burstDots = [
  // Corona superiore aderente al bordo alto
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
  // Lato destro e sinistra alta/bassa (libero il centro-sinistra per la freccia)
  ['x' => 154, 'y' => 94,  's' => 19, 'c' => 'green'],
  ['x' => 34,  'y' => 72,  's' => 14, 'c' => 'blue'],
  // Corona inferiore aderente al bordo basso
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
?>
<div class="block-diagram" data-marea-diagram role="img" aria-label="Schema del funzionamento di Marea: dalla Storia Zero alle Storie Parametrizzate">
  <div class="block-diagram__stage" data-diagram-stage>
    <div class="block-diagram__node block-diagram__circle block-diagram__circle--white">
      <span class="block-diagram__label"><?= esc($step1) ?></span>
    </div>

    <?= $renderArrow() ?>

    <div class="block-diagram__node block-diagram__circle block-diagram__circle--white">
      <span class="block-diagram__label"><?= esc($step2) ?></span>
    </div>

    <?= $renderArrow() ?>

    <div class="block-diagram__node block-diagram__circle block-diagram__circle--white block-diagram__circle--dense">
      <span class="block-diagram__label"><?= esc($step3) ?></span>
    </div>

    <?= $renderArrow() ?>

    <div class="block-diagram__cluster">
      <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--green">
        <span class="block-diagram__label"><?= esc($layerGreen) ?></span>
      </div>
      <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--yellow">
        <span class="block-diagram__label"><?= esc($layerYellow) ?></span>
      </div>
      <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--purple">
        <span class="block-diagram__label"><?= esc($layerPurple) ?></span>
      </div>
      <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--red">
        <span class="block-diagram__label"><?= esc($layerRed) ?></span>
      </div>
      <div class="block-diagram__circle block-diagram__circle--layer block-diagram__layer--blue">
        <span class="block-diagram__label"><?= esc($layerBlue) ?></span>
      </div>
    </div>

    <?= $renderArrow() ?>

    <div class="block-diagram__node block-diagram__circle block-diagram__circle--white">
      <span class="block-diagram__label"><?= esc($step4) ?></span>
    </div>

    <?= $renderArrow() ?>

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
        <span class="block-diagram__label"><?= esc($step5) ?></span>
      </div>
    </div>
  </div>
</div>
