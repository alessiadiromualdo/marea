<?php
$url = $block->link()->toUrl();
$openInNewTab = $block->newTab()->toBool();
?>
<?php if ($url && $block->label()->isNotEmpty()): ?>
<div class="block-button">
  <a
    class="marea-button"
    href="<?= esc($url) ?>"<?= $openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '' ?>
  ><?= $block->label()->html() ?></a>
</div>
<?php endif ?>
