<?php
$text = trim((string)$block->text()->value());
$rawAlign = strtolower(trim((string)$block->align()->or('left')->value()));
$align = in_array($rawAlign, ['left', 'center', 'right'], true) ? $rawAlign : 'left';
?>
<?php if ($text !== ''): ?>
<div class="block-label block-label--<?= esc($align) ?>">
  <span class="block-label__pill"><?= esc($text) ?></span>
</div>
<?php endif ?>
