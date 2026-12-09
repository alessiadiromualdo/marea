<?php
$align = $block->align()->or('left')->value();
$html  = (string)$block->text()->value();
if ($html !== '' && function_exists('marea_typography')) {
  $html = marea_typography($html);
}
?>
<?php if ($html !== ''): ?>
<div class="block-caption align-<?= esc($align) ?>">
  <?= $html ?>
</div>
<?php endif ?>
