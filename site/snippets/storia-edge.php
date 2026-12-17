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
$waveBlurId = 'marea-wave-blur-' . $side;
$waveGradId = 'marea-wave-gradient-' . $side;
$waveFilterX = $side === 'left' ? '-80' : '-40';
$waveInitialPath = $side === 'left'
  ? 'M 9 0 L 9 1000 L -60 1000 L -60 0 Z'
  : 'M 111 0 L 111 1000 L 180 1000 L 180 0 Z';
?>
<div class="marea-storia-portal marea-storia-portal--<?= $side ?>" data-storia-portal data-storia-side="<?= $side ?>">
  <a
    class="marea-storia-edge marea-storia-edge--<?= $side ?>"
    href="<?= esc($targetPage->url()) ?>"
    aria-label="<?= esc($label) ?>"
    title="<?= esc($label) ?>"
    data-storia-trigger
  ><svg
      class="marea-storia-wave"
      viewBox="0 0 120 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-storia-wave
    >
      <defs>
        <filter id="<?= $waveBlurId ?>" filterUnits="userSpaceOnUse" x="<?= $waveFilterX ?>" y="0" width="240" height="1000" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9 0" />
        </filter>
        <linearGradient id="<?= $waveGradId ?>" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000" data-storia-wave-gradient>
          <stop offset="0%" stop-color="#1A1D20" />
          <stop offset="100%" stop-color="#1A1D20" />
        </linearGradient>
      </defs>
      <g filter="url(#<?= $waveBlurId ?>)">
        <path
          class="marea-storia-wave__path marea-storia-wave__path--base"
          d="<?= $waveInitialPath ?>"
          data-storia-wave-path
        />
        <path
          class="marea-storia-wave__path marea-storia-wave__path--layer"
          d="<?= $waveInitialPath ?>"
          fill="url(#<?= $waveGradId ?>)"
          data-storia-wave-path
        />
      </g>
    </svg></a>
</div>
