<?php
$align = $block->align()->or('left')->value();
$html  = $block->text()->or($block->testo())->value();
if ($html !== '' && function_exists('marea_typography')) {
  $html = marea_typography($html);
}
?>
<?php if ($html !== ''): ?>
<div class="block-text parabole-text parabole-text--90 align-<?= esc($align) ?>">
  <?= $html ?>
</div>
<?php endif ?>
