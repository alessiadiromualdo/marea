<?php
/**
 * Elemento ombra sfumata laterale nativo per "Marea" (destra) e "MAREA - STORIA" (sinistra).
 * @var string $side 'right' | 'left'
 * @var \Kirby\Cms\Page|null $targetPage
 */
$side = ($side ?? 'right') === 'left' ? 'left' : 'right';

if (empty($targetPage) || $page->is($targetPage)) {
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
</div>
