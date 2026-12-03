<?php
$raw = $block->text()->value();
$align = $block->align()->or('left')->value();
$escaped = nl2br(html($raw, false));
$rendered = function_exists('marea_render_dots')
  ? marea_render_dots($escaped, ['intro' => true])
  : $escaped;
?>
<?php if ($block->text()->isNotEmpty()): ?>
<div class="block-intro block-intro--align-<?= esc($align) ?>">
  <p class="block-intro__text"><?= $rendered ?></p>
</div>
<?php endif ?>
