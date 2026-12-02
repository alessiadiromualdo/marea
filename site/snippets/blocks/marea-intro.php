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

$escaped = nl2br(html($raw, false));
$dotIndex = 0;

$rendered = preg_replace_callback(
  '/([^\s<>\[\]])\[(yellow|giallo|green|verde|red|rosso|purple|viola|blue|azzurro)\]/iu',
  function (array $matches) use ($colorMap, &$dotIndex): string {
    $char = $matches[1];
    $key = strtolower($matches[2]);
    $color = $colorMap[$key] ?? 'blue';
    $isTall = preg_match('/^[A-ZÀ-Übdfhiklt0-9]$/u', $char) === 1;
    $heightClass = $isTall ? 'block-intro__dot--tall' : 'block-intro__dot--short';
    $variant = ($dotIndex % 3) + 1;
    $dotIndex++;

    return '<span class="block-intro__anchor">'
      . $char
      . '<span class="block-intro__dot block-intro__dot--' . $color
      . ' ' . $heightClass
      . ' block-intro__dot--v' . $variant
      . '" aria-hidden="true"></span>'
      . '</span>';
  },
  $escaped
);
?>
<?php if ($block->text()->isNotEmpty()): ?>
<div class="block-intro">
  <p class="block-intro__text"><?= $rendered ?></p>
</div>
<?php endif ?>
