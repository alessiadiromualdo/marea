<?php
$align = $block->align()->or('left')->value();
$peso  = $block->peso()->or('75')->value();
if (!in_array($peso, ['75', '90'], true)) {
  $peso = '75';
}
$html = $block->text()->or($block->testo())->value();
if ($html !== '' && function_exists('marea_typography')) {
  $html = marea_typography($html);
}
?>
<?php if ($html !== ''): ?>
<div class="block-text parabole-text parabole-text--<?= esc($peso) ?> align-<?= esc($align) ?>">
  <?= $html ?>
</div>
<?php endif ?>
