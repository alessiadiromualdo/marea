<?php
$align = $block->align()->or('left')->value();
$showBullet = $block->showBullet()->isEmpty() ? true : $block->showBullet()->toBool();
$captionHtml = trim((string)$block->caption()->value());
if ($captionHtml !== '' && function_exists('marea_typography')) {
  $captionHtml = marea_typography($captionHtml);
}
$captionAlign = $block->captionAlign()->or($align)->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <h2 class="block-heading block-heading--section align-<?= esc($align) ?><?= $showBullet ? '' : ' block-heading--no-bullet' ?>">
    <?php if ($showBullet): ?>
      <span class="block-heading__bullet" aria-hidden="true"></span>
    <?php endif ?>
    <span class="block-heading__label"><?= $block->text()->html() ?></span>
  </h2>
  <?php if ($captionHtml !== ''): ?>
    <div class="block-heading__caption block-caption align-<?= esc($captionAlign) ?>">
      <?= $captionHtml ?>
    </div>
  <?php endif ?>
<?php endif ?>
