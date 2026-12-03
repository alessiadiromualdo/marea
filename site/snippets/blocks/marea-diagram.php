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

// Costellazione organica di pallini colorati attorno e leggermente sopra il bordo del cerchio "STORIE PARAMETRIZZATE"
// Coordinate (x, y) relative al contenitore 210x240 con cerchio bianco 120x120 centrato (x: 38..158, y: 60..180)
$burstDots = [
  // Corona superiore (alcuni sormontano leggermente il bordo alto del cerchio, lasciando libero il testo centrale)
  ['x' => 42,  'y' => 44,  's' => 11, 'c' => 'yellow'],
  ['x' => 52,  'y' => 34,  's' => 22, 'c' => 'purple'],
  ['x' => 60,  'y' => 22,  's' => 13, 'c' => 'yellow'],
  ['x' => 84,  'y' => 46,  's' => 24, 'c' => 'red'],
  ['x' => 94,  'y' => 26,  's' => 14, 'c' => 'red'],
  ['x' => 104, 'y' => 38,  's' => 18, 'c' => 'blue'],
  ['x' => 112, 'y' => 20,  's' => 13, 'c' => 'green'],
  ['x' => 124, 'y' => 10,  's' => 22, 'c' => 'yellow'],
  ['x' => 132, 'y' => 38,  's' => 15, 'c' => 'blue'],
  ['x' => 146, 'y' => 36,  's' => 20, 'c' => 'yellow'],
  ['x' => 136, 'y' => 56,  's' => 14, 'c' => 'purple'],
  ['x' => 148, 'y' => 54,  's' => 20, 'c' => 'blue'],
  ['x' => 144, 'y' => 74,  's' => 15, 'c' => 'red'],
  // Lato destro e sinistra alta/bassa (libero il centro-sinistra per la freccia)
  ['x' => 168, 'y' => 90,  's' => 19, 'c' => 'green'],
  ['x' => 24,  'y' => 64,  's' => 14, 'c' => 'blue'],
  // Corona inferiore (alcuni sormontano leggermente il bordo basso del cerchio)
  ['x' => 28,  'y' => 148, 's' => 21, 'c' => 'purple'],
  ['x' => 46,  'y' => 152, 's' => 15, 'c' => 'blue'],
  ['x' => 66,  'y' => 160, 's' => 14, 'c' => 'red'],
  ['x' => 72,  'y' => 174, 's' => 19, 'c' => 'yellow'],
  ['x' => 60,  'y' => 184, 's' => 23, 'c' => 'blue'],
  ['x' => 82,  'y' => 194, 's' => 15, 'c' => 'purple'],
  ['x' => 98,  'y' => 178, 's' => 24, 'c' => 'green'],
  ['x' => 116, 'y' => 194, 's' => 20, 'c' => 'red'],
  ['x' => 130, 'y' => 154, 's' => 15, 'c' => 'blue'],
  ['x' => 144, 'y' => 152, 's' => 22, 'c' => 'purple'],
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
