<?php
$defaultPalette = ['#FFF176', '#83E6A0', '#FF6666', '#C49AFF', '#80BFFF'];

$pickPaletteColor = static function (array $palette, int $index): string {
  return $palette[$index % count($palette)];
};

$slidesStructure = $block->slides()->toStructure();
$items = [];
$slideIndex = 0;

foreach ($slidesStructure as $slide) {
  $file = $slide->image()->toFile();
  if (!$file) {
    continue;
  }

  $rawTint = strtolower(trim((string)$slide->tintColor()->value()));
  $isOriginal = $rawTint === 'original';
  $coordinatedColor = $isOriginal
    ? '#1A1D20'
    : ($rawTint !== '' ? $rawTint : $pickPaletteColor($defaultPalette, $slideIndex));

  $items[] = [
    'src'      => $file->url(),
    'alt'      => $file->alt()->or($slide->caption())->or('Fotografia Marea')->value(),
    'caption'  => $slide->caption()->value(),
    'color'    => $coordinatedColor,
    'original' => $isOriginal,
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
      'caption' => '01 — Postazione settimanale di raccolta dati nell’atrio dell’Università di Design di San Marino. Clicca o trascina per scorrere.',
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
      'src'      => $ph['src'],
      'alt'      => $ph['alt'],
      'caption'  => $ph['caption'],
      'color'    => $pickPaletteColor($defaultPalette, $idx),
      'original' => false,
    ];
  }
}

$first = $items[0];
?>
<div class="block-slider" data-marea-slider>
  <div class="block-slider__caption-wrap">
    <p
      class="block-slider__caption"
      data-slider-caption
      style="color: <?= esc($first['color']) ?>;"
    ><?= nl2br(esc($first['caption'])) ?></p>
  </div>

  <div class="block-slider__viewport" data-slider-viewport>
    <div class="block-slider__track" data-slider-track>
      <?php foreach ($items as $index => $slide): ?>
        <?php $isActive = $index === 0; ?>
        <?php $isOriginal = !empty($slide['original']); ?>
        <figure
          class="block-slider__slide<?= $isActive ? ' is-active' : '' ?><?= $isOriginal ? ' block-slider__slide--original' : '' ?>"
          data-slider-slide
          data-index="<?= $index ?>"
          data-caption="<?= esc($slide['caption']) ?>"
          data-color="<?= esc($slide['color']) ?>"
          style="--slide-tint-color: <?= esc($slide['color']) ?>;"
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
              <?php if (!$isOriginal): ?>
                <span class="block-slider__tint" aria-hidden="true"></span>
              <?php endif ?>
            </span>
          </button>
        </figure>
      <?php endforeach ?>
    </div>
  </div>

  <div class="block-slider__dots" data-slider-dots role="group" aria-label="Navigazione slide">
    <?php foreach ($items as $index => $slide): ?>
      <?php $isActive = $index === 0; ?>
      <button
        type="button"
        class="block-slider__dot<?= $isActive ? ' is-active' : '' ?>"
        data-slider-dot
        data-index="<?= $index ?>"
        style="--dot-active-color: <?= esc($slide['color']) ?>;"
        aria-label="Vai alla foto <?= $index + 1 ?> di <?= count($items) ?>"
        <?= $isActive ? 'aria-current="true"' : '' ?>
      ></button>
    <?php endforeach ?>
  </div>
</div>
