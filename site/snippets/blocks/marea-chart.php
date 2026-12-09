<?php
$ariaLabel = $block->ariaLabel()->or('Grafico parametrico generato dai pallini del testo introduttivo')->value();
?>
<div
  class="block-chart"
  data-marea-chart
  role="img"
  aria-label="<?= esc($ariaLabel) ?>"
>
  <svg class="block-chart__svg" aria-hidden="true" focusable="false">
    <g class="block-chart__grid"></g>
    <g class="block-chart__axes"></g>
    <path class="block-chart__curve" fill="none"></path>
  </svg>
</div>
