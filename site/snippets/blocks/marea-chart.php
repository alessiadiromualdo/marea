<?php
$defaultPalette = ['#FFF176', '#80BFFF', '#FF6666', '#83E6A0', '#C49AFF'];
$defaultValues  = [26, 60, 40, 80, 52, 86, 34, 68, 46, 76];

$points = [];
$index = 0;

foreach ($block->points()->toStructure() as $item) {
  $val = $item->value()->isNotEmpty() ? (float)$item->value()->value() : 50.0;
  $points[] = [
    'label' => $item->label()->value(),
    'value' => max(0.0, min(100.0, $val)),
    'color' => $item->color()->or($defaultPalette[$index % count($defaultPalette)])->value(),
  ];
  $index++;
}

if (empty($points)) {
  foreach ($defaultValues as $i => $val) {
    $points[] = [
      'label' => 'Punto ' . ($i + 1),
      'value' => $val,
      'color' => $defaultPalette[$i % count($defaultPalette)],
    ];
  }
}

$minHeight = $block->height()->isNotEmpty()
  ? max(120, min(600, (int)$block->height()->value()))
  : 220;

$ariaLabel = $block->ariaLabel()->or('Grafico parametrico Marea')->value();
?>
<div
  class="block-chart"
  data-marea-chart
  data-points="<?= esc(json_encode($points, JSON_UNESCAPED_UNICODE), 'attr') ?>"
  role="button"
  tabindex="0"
  aria-label="<?= esc($ariaLabel) ?>"
  title="Clicca per animare il grafico"
  style="--chart-min-height: <?= $minHeight ?>px;"
>
  <svg class="block-chart__svg" aria-hidden="true" focusable="false">
    <g class="block-chart__grid"></g>
    <g class="block-chart__axes"></g>
    <path class="block-chart__curve" fill="none"></path>
    <g class="block-chart__dots"></g>
  </svg>
</div>
