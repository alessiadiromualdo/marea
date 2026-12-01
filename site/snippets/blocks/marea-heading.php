<?php
$level = $block->level()->or('h1')->value();
if (!in_array($level, ['h1', 'h2', 'h3'], true)) {
  $level = 'h1';
}
$align = $block->align()->or('left')->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
<<?= $level ?> class="block-heading block-heading--<?= esc($level) ?> align-<?= esc($align) ?>">
  <?= $block->text()->html() ?>
</<?= $level ?>>
<?php endif ?>
