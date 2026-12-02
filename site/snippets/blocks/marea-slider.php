<?php
$defaultPalette = ['#FFF176', '#83E6A0', '#FF6666', '#C49AFF', '#80BFFF'];

$parsePalette = static function ($field, array $fallback): array {
  $list = array_values(array_filter(array_map('trim', $field->split(','))));
  return !empty($list) ? $list : $fallback;
};

$pickColor = static function (string $mode, string $fixed, array $palette, int $index): string {
  if ($mode === 'variable' && !empty($palette)) {
    return $palette[$index % count($palette)];
  }
  return $fixed;
};

// 1. Impostazioni Didascalie (Site -> Impostazioni + eventuale override blocco)
$siteCaptionMode    = $site->captionColorMode()->or('fixed')->value();
$siteCaptionColor   = $site->captionColor()->or('#1A1D20')->value();
$siteCaptionPalette = $parsePalette($site->captionPalette(), $defaultPalette);
$siteCaptionOpacity = $site->captionOpacity()->isNotEmpty()
  ? (float)$site->captionOpacity()->value()
  : 100.0;

$rawCaptionMode  = $block->captionColorMode()->or('inherit')->value();
$captionMode     = $rawCaptionMode === 'inherit' ? $siteCaptionMode : $rawCaptionMode;
$captionFixed    = $block->captionColor()->or($siteCaptionColor)->value();
$captionPalette  = $rawCaptionMode === 'variable'
  ? $parsePalette($block->captionPalette(), $siteCaptionPalette)
  : $siteCaptionPalette;
$captionOpacityVal = $block->captionOpacity()->isNotEmpty()
  ? (float)$block->captionOpacity()->value()
  : $siteCaptionOpacity;
$captionOpacity = max(0.1, min(1, $captionOpacityVal / 100));

// 2. Impostazioni Foto / Viraggio (Site -> Impostazioni + eventuale override blocco)
$siteTintMode      = $site->sliderTintMode()->or('multiply')->value();
$siteTintColorMode = $site->sliderTintColorMode()->or('fixed')->value();
$siteTintColor     = $site->sliderTintColor()->or('#80BFFF')->value();
$siteTintPalette   = $parsePalette($site->sliderTintPalette(), $defaultPalette);
$siteTintIntensity = $site->sliderTintIntensity()->isNotEmpty()
  ? (float)$site->sliderTintIntensity()->value()
  : 100.0;

$rawTintMode      = $block->tintMode()->or('inherit')->value();
$tintMode         = $rawTintMode === 'inherit' ? $siteTintMode : $rawTintMode;
$rawTintColorMode = $block->tintColorMode()->or('inherit')->value();
$tintColorMode    = $rawTintColorMode === 'inherit' ? $siteTintColorMode : $rawTintColorMode;
$tintFixed        = $block->tintColor()->or($siteTintColor)->value();
$tintPalette      = $rawTintColorMode === 'variable'
  ? $parsePalette($block->tintPalette(), $siteTintPalette)
  : $siteTintPalette;
$tintIntensity    = $block->tintIntensity()->isNotEmpty()
  ? (float)$block->tintIntensity()->value()
  : $siteTintIntensity;
$tintOpacity      = max(0, min(1, $tintIntensity / 100));

// 3. Impostazioni Pallini 10x10 (completamente separate; i non attivi restano #D9D9D9)
$siteDotMode    = $site->sliderDotColorMode()->or('fixed')->value();
$siteDotColor   = $site->sliderDotColor()->or('#80BFFF')->value();
$siteDotPalette = $parsePalette($site->sliderDotPalette(), $defaultPalette);

$rawDotMode = $block->dotColorMode()->or('inherit')->value();
$dotMode    = $rawDotMode === 'inherit' ? $siteDotMode : $rawDotMode;
$dotFixed   = $block->dotColor()->or($siteDotColor)->value();
$dotPalette = $rawDotMode === 'variable'
  ? $parsePalette($block->dotPalette(), $siteDotPalette)
  : $siteDotPalette;

$slidesStructure = $block->slides()->toStructure();
$items = [];
$slideIndex = 0;

foreach ($slidesStructure as $slide) {
  $file = $slide->image()->toFile();
  if (!$file) {
    continue;
  }

  $defaultSlideCaptionColor = $pickColor($captionMode, $captionFixed, $captionPalette, $slideIndex);
  $defaultSlideTintColor    = $pickColor($tintColorMode, $tintFixed, $tintPalette, $slideIndex);
  $defaultSlideDotColor     = $pickColor($dotMode, $dotFixed, $dotPalette, $slideIndex);

  $items[] = [
    'src'          => $file->url(),
    'alt'          => $file->alt()->or($slide->caption())->or('Fotografia Marea')->value(),
    'caption'      => $slide->caption()->value(),
    'captionColor' => $slide->captionColor()->or($defaultSlideCaptionColor)->value(),
    'tintColor'    => $slide->tintColor()->or($defaultSlideTintColor)->value(),
    'dotColor'     => $slide->dotColor()->or($defaultSlideDotColor)->value(),
  ];
  $slideIndex++;
}

// Anteprime segnaposto B&N se non sono ancora state caricate foto nel Panel
if (empty($items)) {
  $makePlaceholderSvg = static function (int $w, int $h, string $label, string $pattern): string {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' . $w . '" height="' . $h . '" viewBox="0 0 ' . $w . ' ' . $h . '">'
      . '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
      . '<stop offset="0%" stop-color="#e5e5e5"/><stop offset="55%" stop-color="#a8a8a8"/><stop offset="100%" stop-color="#2e2e2e"/>'
      . '</linearGradient></defs>'
      . '<rect width="100%" height="100%" fill="url(#g)"/>'
      . $pattern
      . '<text x="28" y="' . ($h - 28) . '" fill="#ffffff" fill-opacity="0.85" font-family="sans-serif" font-size="18" font-weight="700">' . $label . '</text>'
      . '</svg>';
    return 'data:image/svg+xml;charset=UTF-8,' . rawurlencode($svg);
  };

  $placeholders = [
    [
      'src'     => $makePlaceholderSvg(740, 553, 'Foto 01 — 4:3', '<circle cx="240" cy="240" r="150" fill="#ffffff" fill-opacity="0.32"/><rect x="380" y="120" width="240" height="320" fill="#1a1d20" fill-opacity="0.28"/>'),
      'alt'     => 'Anteprima fotografia 1',
      'caption' => '01 — Postazione settimanale di raccolta dati nell’atrio dell’Università di Design di San Marino. Clicca sulla foto per scorrere.',
    ],
    [
      'src'     => $makePlaceholderSvg(420, 553, 'Foto 02 — 3:4', '<rect x="50" y="70" width="320" height="220" fill="#1a1d20" fill-opacity="0.35"/><circle cx="210" cy="390" r="95" fill="#ffffff" fill-opacity="0.4"/>'),
      'alt'     => 'Anteprima fotografia 2',
      'caption' => '02 — Partecipazione della comunità accademica e mappatura qualitativa delle risposte.',
    ],
    [
      'src'     => $makePlaceholderSvg(553, 553, 'Foto 03 — 1:1', '<polygon points="80,470 280,90 480,470" fill="#1a1d20" fill-opacity="0.3"/><circle cx="280" cy="290" r="110" fill="#ffffff" fill-opacity="0.35"/>'),
      'alt'     => 'Anteprima fotografia 3',
      'caption' => '03 — Codifica dei contributi raccolti in variabili parametriche e layer narrativi.',
    ],
    [
      'src'     => $makePlaceholderSvg(820, 520, 'Foto 04 — 16:10', '<rect x="90" y="90" width="640" height="140" fill="#ffffff" fill-opacity="0.34"/><rect x="180" y="270" width="460" height="150" fill="#1a1d20" fill-opacity="0.32"/>'),
      'alt'     => 'Anteprima fotografia 4',
      'caption' => '04 — Visualizzazione dei parametri e trasformazione progressiva della Storia Zero.',
    ],
  ];

  foreach ($placeholders as $idx => $ph) {
    $items[] = [
      'src'          => $ph['src'],
      'alt'          => $ph['alt'],
      'caption'      => $ph['caption'],
      'captionColor' => $pickColor($captionMode, $captionFixed, $captionPalette, $idx),
      'tintColor'    => $pickColor($tintColorMode, $tintFixed, $tintPalette, $idx),
      'dotColor'     => $pickColor($dotMode, $dotFixed, $dotPalette, $idx),
    ];
  }
}

$first = $items[0];
?>
<div
  class="block-slider block-slider--tint-<?= esc($tintMode) ?>"
  data-marea-slider
  data-tint-mode="<?= esc($tintMode) ?>"
  style="--slider-tint-opacity: <?= esc((string)$tintOpacity) ?>; --slider-caption-opacity: <?= esc((string)$captionOpacity) ?>;"
>
  <div class="block-slider__caption-wrap">
    <p
      class="block-slider__caption"
      data-slider-caption
      style="color: <?= esc($first['captionColor']) ?>;"
    ><?= nl2br(esc($first['caption'])) ?></p>
  </div>

  <div class="block-slider__viewport" data-slider-viewport>
    <div class="block-slider__track" data-slider-track>
      <?php foreach ($items as $index => $slide): ?>
        <?php $isActive = $index === 0; ?>
        <figure
          class="block-slider__slide<?= $isActive ? ' is-active' : '' ?>"
          data-slider-slide
          data-index="<?= $index ?>"
          data-caption="<?= esc($slide['caption']) ?>"
          data-caption-color="<?= esc($slide['captionColor']) ?>"
          data-tint-color="<?= esc($slide['tintColor']) ?>"
          style="--slide-tint-color: <?= esc($slide['tintColor']) ?>;"
        >
          <button
            type="button"
            class="block-slider__trigger"
            data-slider-trigger
            aria-label="Mostra foto <?= $index + 1 ?> di <?= count($items) ?>"
          >
            <span class="block-slider__frame">
              <img
                class="block-slider__img"
                src="<?= esc($slide['src']) ?>"
                alt="<?= esc($slide['alt']) ?>"
                loading="lazy"
                draggable="false"
              >
              <span class="block-slider__tint" aria-hidden="true"></span>
            </span>
          </button>
        </figure>
      <?php endforeach ?>
    </div>
  </div>

  <div class="block-slider__dots" data-slider-dots role="status" aria-label="Posizione slide corrente">
    <?php foreach ($items as $index => $slide): ?>
      <?php $isActive = $index === 0; ?>
      <span
        class="block-slider__dot<?= $isActive ? ' is-active' : '' ?>"
        data-slider-dot
        data-index="<?= $index ?>"
        style="--dot-active-color: <?= esc($slide['dotColor']) ?>;"
        <?= $isActive ? 'aria-current="true"' : '' ?>
      ></span>
    <?php endforeach ?>
  </div>
</div>
