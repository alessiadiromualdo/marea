<?php
// Impostazioni globali da Site -> Impostazioni (sezioni separate per didascalie e viraggio foto)
$siteCaptionColor   = $site->captionColor()->or('#1A1D20')->value();
$siteCaptionOpacity = $site->captionOpacity()->isNotEmpty()
  ? (float)$site->captionOpacity()->value()
  : 100.0;
$siteTintMode       = $site->sliderTintMode()->or('multiply')->value();
$siteTintColor      = $site->sliderTintColor()->or('#80BFFF')->value();
$siteTintIntensity  = $site->sliderTintIntensity()->isNotEmpty()
  ? (float)$site->sliderTintIntensity()->value()
  : 100.0;

// Eventuali override locali sul blocco slider
$defaultCaptionColor = $block->captionColor()->or($siteCaptionColor)->value();
$captionOpacityVal   = $block->captionOpacity()->isNotEmpty()
  ? (float)$block->captionOpacity()->value()
  : $siteCaptionOpacity;
$rawTintMode         = $block->tintMode()->or('inherit')->value();
$tintMode            = $rawTintMode === 'inherit' ? $siteTintMode : $rawTintMode;
$defaultTintColor    = $block->tintColor()->or($siteTintColor)->value();
$tintIntensity       = $block->tintIntensity()->isNotEmpty()
  ? (float)$block->tintIntensity()->value()
  : $siteTintIntensity;

$captionOpacity = max(0.1, min(1, $captionOpacityVal / 100));
$tintOpacity    = max(0, min(1, $tintIntensity / 100));

$slidesStructure = $block->slides()->toStructure();
$items = [];

foreach ($slidesStructure as $slide) {
  $file = $slide->image()->toFile();
  if (!$file) {
    continue;
  }

  $captionText  = $slide->caption()->value();
  $captionColor = $slide->captionColor()->or($defaultCaptionColor)->value();
  $tintColor    = $slide->tintColor()->or($defaultTintColor)->value();

  $items[] = [
    'src'          => $file->url(),
    'alt'          => $file->alt()->or($slide->caption())->or('Fotografia Marea')->value(),
    'caption'      => $captionText,
    'captionColor' => $captionColor,
    'tintColor'    => $tintColor,
  ];
}

// Se non sono ancora state caricate foto dal Panel, mostra 4 anteprime segnaposto B&N
// con proporzioni variabili (<= 553px di altezza) per testare subito scorrimento, viraggio e pallini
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

  $items = [
    [
      'src'          => $makePlaceholderSvg(740, 553, 'Foto 01 — 4:3', '<circle cx="240" cy="240" r="150" fill="#ffffff" fill-opacity="0.32"/><rect x="380" y="120" width="240" height="320" fill="#1a1d20" fill-opacity="0.28"/>'),
      'alt'          => 'Anteprima fotografia 1',
      'caption'      => '01 — Postazione settimanale di raccolta dati nell’atrio dell’Università di Design di San Marino. Clicca sulla foto per scorrere.',
      'captionColor' => $defaultCaptionColor,
      'tintColor'    => $defaultTintColor,
    ],
    [
      'src'          => $makePlaceholderSvg(420, 553, 'Foto 02 — 3:4', '<rect x="50" y="70" width="320" height="220" fill="#1a1d20" fill-opacity="0.35"/><circle cx="210" cy="390" r="95" fill="#ffffff" fill-opacity="0.4"/>'),
      'alt'          => 'Anteprima fotografia 2',
      'caption'      => '02 — Partecipazione della comunità accademica e mappatura qualitativa delle risposte.',
      'captionColor' => $defaultCaptionColor,
      'tintColor'    => $defaultTintColor,
    ],
    [
      'src'          => $makePlaceholderSvg(553, 553, 'Foto 03 — 1:1', '<polygon points="80,470 280,90 480,470" fill="#1a1d20" fill-opacity="0.3"/><circle cx="280" cy="290" r="110" fill="#ffffff" fill-opacity="0.35"/>'),
      'alt'          => 'Anteprima fotografia 3',
      'caption'      => '03 — Codifica dei contributi raccolti in variabili parametriche e layer narrativi.',
      'captionColor' => $defaultCaptionColor,
      'tintColor'    => $defaultTintColor,
    ],
    [
      'src'          => $makePlaceholderSvg(820, 520, 'Foto 04 — 16:10', '<rect x="90" y="90" width="640" height="140" fill="#ffffff" fill-opacity="0.34"/><rect x="180" y="270" width="460" height="150" fill="#1a1d20" fill-opacity="0.32"/>'),
      'alt'          => 'Anteprima fotografia 4',
      'caption'      => '04 — Visualizzazione dei parametri e trasformazione progressiva della Storia Zero.',
      'captionColor' => $defaultCaptionColor,
      'tintColor'    => $defaultTintColor,
    ],
  ];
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
      <?php
      $isActive = $index === 0;
      $dotColor = $tintMode === 'none' ? '#1A1D20' : $slide['tintColor'];
      ?>
      <span
        class="block-slider__dot<?= $isActive ? ' is-active' : '' ?>"
        data-slider-dot
        data-index="<?= $index ?>"
        style="--dot-active-color: <?= esc($dotColor) ?>;"
        <?= $isActive ? 'aria-current="true"' : '' ?>
      ></span>
    <?php endforeach ?>
  </div>
</div>
