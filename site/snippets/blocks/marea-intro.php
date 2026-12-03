<?php
$raw = $block->text()->value();

$colorMap = [
  'yellow'  => 'yellow',
  'giallo'  => 'yellow',
  'green'   => 'green',
  'verde'   => 'green',
  'red'     => 'red',
  'rosso'   => 'red',
  'purple'  => 'purple',
  'viola'   => 'purple',
  'blue'    => 'blue',
  'azzurro' => 'blue',
];

$driftDurations = ['3.1s', '3.8s', '2.9s', '4.2s', '3.5s', '3.3s', '4.0s', '2.8s', '3.7s', '3.4s'];
$driftDelays    = ['-0.4s', '-1.7s', '-0.9s', '-2.5s', '-1.2s', '-2.1s', '-0.6s', '-1.9s', '-2.8s', '-1.4s'];

$escaped = nl2br(html($raw, false));
$dotIndex = 0;

$rendered = preg_replace_callback(
  '/([^\s<>\[\]])\[(yellow|giallo|green|verde|red|rosso|purple|viola|blue|azzurro)\]/iu',
  function (array $matches) use ($colorMap, $driftDurations, $driftDelays, &$dotIndex): string {
    $char = $matches[1];
    $key = strtolower($matches[2]);
    $color = $colorMap[$key] ?? 'blue';
    $isTall = preg_match('/^[A-ZÀ-Übdfhiklt0-9]$/u', $char) === 1;
    $heightClass = $isTall ? 'block-intro__dot--tall' : 'block-intro__dot--short';
    $variant = ($dotIndex % 3) + 1;
    $driftVariant = ($dotIndex % 3) + 1;
    $dur = $driftDurations[$dotIndex % count($driftDurations)];
    $del = $driftDelays[$dotIndex % count($driftDelays)];
    $dotIndex++;

    return '<span class="block-intro__anchor">'
      . $char
      . '<span class="block-intro__dot block-intro__dot--' . $color
      . ' ' . $heightClass
      . ' block-intro__dot--v' . $variant
      . ' block-intro__dot--drift' . $driftVariant
      . '" style="--drift-duration: ' . $dur . '; --drift-delay: ' . $del . '" aria-hidden="true">'
      . '<span class="block-intro__dot-core"></span>'
      . '</span>'
      . '</span>';
  },
  $escaped
);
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
