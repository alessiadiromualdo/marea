<?php
$cards = [
  [
    'tone'     => 'white',
    'subtitle' => $block->card1Subtitle()->value(),
    'text'     => $block->card1Text()->value(),
  ],
  [
    'tone'     => 'gray',
    'subtitle' => $block->card2Subtitle()->value(),
    'text'     => $block->card2Text()->value(),
  ],
  [
    'tone'     => 'gray',
    'subtitle' => $block->card3Subtitle()->value(),
    'text'     => $block->card3Text()->value(),
  ],
  [
    'tone'     => 'white',
    'subtitle' => $block->card4Subtitle()->value(),
    'text'     => $block->card4Text()->value(),
  ],
];
?>
<div class="block-grid4">
  <?php foreach ($cards as $card): ?>
    <article class="block-grid4__card block-grid4__card--<?= $card['tone'] ?>">
      <?php if ($card['subtitle'] !== ''): ?>
        <h3 class="block-grid4__subtitle"><?= esc($card['subtitle']) ?></h3>
      <?php endif ?>
      <?php if ($card['text'] !== ''): ?>
        <div class="block-grid4__text">
          <?= function_exists('marea_typography') ? marea_typography($card['text']) : $card['text'] ?>
        </div>
      <?php endif ?>
    </article>
  <?php endforeach ?>
</div>
