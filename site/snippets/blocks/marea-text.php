<?php
$align = $block->align()->or('left')->value();
$html  = $block->text()->value();
if ($html !== '' && function_exists('marea_typography')) {
  $html = marea_typography($html);
}
if ($html !== '' && function_exists('marea_render_dots')) {
  $html = marea_render_dots($html);
}
?>
<?php if ($html !== ''): ?>
<div class="block-text align-<?= esc($align) ?>">
  <?= $html ?>
</div>
<?php endif ?>
