<?php
$file = $block->image()->toFile();
$tint = $block->tint()->or('none')->value();
$hasTint = $tint !== 'none';
$caption = trim((string)$block->caption()->value());
$rawWeight = trim((string)$block->captionWeight()->or('64')->value());
$captionWeight = in_array($rawWeight, ['64', '90'], true) ? $rawWeight : '64';
?>
<?php if ($file): ?>
<figure class="block-image<?= $hasTint ? ' block-image--tint-' . esc($tint) : '' ?>">
  <div class="block-image__frame"<?= $hasTint ? ' data-image-tint-toggle tabindex="0" role="button" aria-pressed="false"' : '' ?>>
    <img
      src="<?= esc($file->url()) ?>"
      alt="<?= esc($file->alt()->or($block->caption())->or('')->value()) ?>"
      loading="lazy"
    >
  </div>
  <?php if ($caption !== ''): ?>
    <figcaption class="block-image__caption block-image__caption--w<?= esc($captionWeight) ?>">
      <?= function_exists('marea_typography') ? marea_typography(nl2br(esc($caption))) : nl2br(esc($caption)) ?>
    </figcaption>
  <?php endif ?>
</figure>
<?php endif ?>
