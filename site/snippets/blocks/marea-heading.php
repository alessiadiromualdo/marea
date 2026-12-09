<?php
$align = $block->align()->or('left')->value();
$showBullet = $block->showBullet()->isEmpty() ? true : $block->showBullet()->toBool();
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <h2 class="block-heading block-heading--section align-<?= esc($align) ?><?= $showBullet ? '' : ' block-heading--no-bullet' ?>">
    <?php if ($showBullet): ?>
      <span class="block-heading__bullet" aria-hidden="true"></span>
    <?php endif ?>
    <span class="block-heading__label"><?= $block->text()->html() ?></span>
  </h2>
<?php endif ?>
