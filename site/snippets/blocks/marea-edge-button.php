<?php
$side = $block->side()->or('right')->value();
if ($side !== 'left' && $side !== 'right') {
  $side = 'right';
}

$targetPage = $block->target()->toPage();
if (!$targetPage) {
  $targetPage = $side === 'left'
    ? $site->homePage()
    : ($kirby->page('page://zuf1b4ilppfvhigg') ?? $site->find('marea-storia'));
}

if (!$targetPage || $page->is($targetPage)) {
  return;
}

$label = $side === 'left'
  ? 'Torna a ' . $targetPage->title()->value()
  : $targetPage->title()->value();
?>
<div class="marea-storia-portal marea-storia-portal--<?= $side ?>" data-storia-portal data-storia-side="<?= $side ?>">
  <a
    class="marea-storia-edge marea-storia-edge--<?= $side ?>"
    href="<?= esc($targetPage->url()) ?>"
    aria-label="<?= esc($label) ?>"
    title="<?= esc($label) ?>"
    data-storia-trigger
  ></a>
  <div class="marea-storia-curtain marea-storia-curtain--<?= $side ?>" data-storia-curtain aria-hidden="true">
    <?php if ($side === 'right'): ?>
      <div class="marea-storia-curtain__shadow"></div>
      <div class="marea-storia-curtain__sheet"></div>
    <?php else: ?>
      <div class="marea-storia-curtain__sheet"></div>
      <div class="marea-storia-curtain__shadow"></div>
    <?php endif ?>
  </div>
</div>
