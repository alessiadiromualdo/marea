<?php
$align = $block->align()->or('left')->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
<div class="block-text align-<?= esc($align) ?>">
  <?= $block->text() ?>
</div>
<?php endif ?>
