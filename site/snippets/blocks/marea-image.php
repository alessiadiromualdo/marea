<?php
$file = $block->image()->toFile();
$tint = $block->tint()->or('none')->value();
?>
<?php if ($file): ?>
<figure class="block-image<?= $tint !== 'none' ? ' block-image--tint-' . esc($tint) : '' ?>">
  <div class="block-image__frame">
    <img
      src="<?= esc($file->url()) ?>"
      alt="<?= esc($file->alt()->or($block->caption())->or('')->value()) ?>"
      loading="lazy"
    >
  </div>
  <?php if ($block->caption()->isNotEmpty()): ?>
    <figcaption class="block-image__caption"><?= $block->caption()->html() ?></figcaption>
  <?php endif ?>
</figure>
<?php endif ?>
