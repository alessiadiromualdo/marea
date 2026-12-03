<?php
$align = $block->align()->or('left')->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <h2 class="block-heading block-heading--section align-<?= esc($align) ?>">
    <span class="block-heading__bullet" aria-hidden="true"></span>
    <span class="block-heading__label"><?= $block->text()->html() ?></span>
  </h2>
<?php endif ?>
