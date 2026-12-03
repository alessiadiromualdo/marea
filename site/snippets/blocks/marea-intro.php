<?php
$raw = $block->text()->value();

// Rimuove eventuali vecchi tag manuali [yellow], [blue], ecc. se presenti nei contenuti salvati
$cleanText = preg_replace('/\[(yellow|giallo|green|verde|red|rosso|purple|viola|blue|azzurro)\]/iu', '', $raw);

$colors         = ['yellow', 'blue', 'red', 'green', 'purple'];
$driftDurations = ['3.1s', '3.8s', '2.9s', '4.2s', '3.5s', '3.3s', '4.0s', '2.8s', '3.7s', '3.4s'];
$driftDelays    = ['-0.4s', '-1.7s', '-0.9s', '-2.5s', '-1.2s', '-2.1s', '-0.6s', '-1.9s', '-2.8s', '-1.4s'];

$chars = preg_split('//u', $cleanText, -1, PREG_SPLIT_NO_EMPTY) ?: [];
$letterCount = 0;
$dotIndex = 0;
$rendered = '';

foreach ($chars as $char) {
  if ($char === "\r") {
    continue;
  }
  if ($char === "\n") {
    $rendered .= '<br>';
    continue;
  }

  $isLetter = preg_match('/^\p{L}$/u', $char) === 1;
  if ($isLetter) {
    $letterCount++;
    if ($letterCount >= 5 && ($letterCount - 5) % 11 === 0) {
      $color = $colors[$dotIndex % count($colors)];
      $isTall = preg_match('/^[A-ZÀ-Übdfhiklt]$/u', $char) === 1;
      $heightClass = $isTall ? 'block-intro__dot--tall' : 'block-intro__dot--short';
      $variant = ($dotIndex % 3) + 1;
      $driftVariant = ($dotIndex % 3) + 1;
      $dur = $driftDurations[$dotIndex % count($driftDurations)];
      $del = $driftDelays[$dotIndex % count($driftDelays)];
      $dotIndex++;

      $rendered .= '<span class="block-intro__anchor">'
        . htmlspecialchars($char, ENT_QUOTES, 'UTF-8')
        . '<span class="block-intro__dot block-intro__dot--' . $color
        . ' ' . $heightClass
        . ' block-intro__dot--v' . $variant
        . ' block-intro__dot--drift' . $driftVariant
        . '" style="--drift-duration: ' . $dur . '; --drift-delay: ' . $del . '" aria-hidden="true">'
        . '<span class="block-intro__dot-core"></span>'
        . '</span>'
        . '</span>';
      continue;
    }
  }

  $rendered .= htmlspecialchars($char, ENT_QUOTES, 'UTF-8');
}
?>
<?php if ($block->text()->isNotEmpty()): ?>
<?php
$align = $block->align()->or('left')->value();
$size  = $block->size()->or('display')->value();
?>
<div class="block-intro block-intro--align-<?= esc($align) ?> block-intro--size-<?= esc($size) ?>">
  <p class="block-intro__text"><?= $rendered ?></p>
</div>
<?php endif ?>
