<?php
$align = $block->align()->or('left')->value();
$showBullet = $block->showBullet()->isEmpty() ? true : $block->showBullet()->toBool();
$bulletColor = trim((string)$block->bulletColor()->value());
$allowedBulletColors = ['yellow', 'green', 'red', 'purple', 'blue'];
if (!in_array($bulletColor, $allowedBulletColors, true)) {
  $bulletColor = '';
}
$isButton = $block->isButton()->toBool();
$targetPage = $isButton ? $block->targetPage()->toPage() : null;
$captionHtml = trim((string)$block->caption()->value());
if ($captionHtml !== '' && function_exists('marea_typography')) {
  $captionHtml = marea_typography($captionHtml);
}
$captionAlign = $block->captionAlign()->or($align)->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <h2 class="block-heading block-heading--section align-<?= esc($align) ?><?= $showBullet ? '' : ' block-heading--no-bullet' ?><?= $targetPage ? ' block-heading--button' : '' ?>">
    <?php if ($targetPage): ?>
      <a class="block-heading__link" href="<?= esc($targetPage->url()) ?>">
        <?php if ($showBullet): ?>
          <span class="block-heading__bullet<?= $bulletColor !== '' ? ' block-heading__bullet--' . esc($bulletColor) : '' ?>" aria-hidden="true"></span>
        <?php endif ?>
        <span class="block-heading__label"><?= $block->text()->html() ?></span>
      </a>
    <?php else: ?>
      <?php if ($showBullet): ?>
        <span class="block-heading__bullet<?= $bulletColor !== '' ? ' block-heading__bullet--' . esc($bulletColor) : '' ?>" aria-hidden="true"></span>
      <?php endif ?>
      <span class="block-heading__label"><?= $block->text()->html() ?></span>
    <?php endif ?>
  </h2>
  <?php if ($captionHtml !== ''): ?>
    <div class="block-heading__caption block-caption align-<?= esc($captionAlign) ?>">
      <?= $captionHtml ?>
    </div>
  <?php endif ?>
<?php endif ?>
