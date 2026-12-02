<?php
$align = $block->align()->or('left')->value();
$dotColors = ['yellow', 'green', 'red', 'purple', 'blue'];
?>
<?php if ($block->text()->isNotEmpty()): ?>
<div class="block-intro block-intro--align-<?= esc($align) ?>">
  <div class="block-intro__dots" aria-hidden="true">
    <?php foreach ($dotColors as $color): ?>
      <span class="block-intro__dot block-intro__dot--<?= $color ?>"></span>
    <?php endforeach ?>
  </div>

  <p class="block-intro__text">
    <?= nl2br($block->text()->html()) ?>
  </p>

  <div class="block-intro__dots" aria-hidden="true">
    <?php foreach ($dotColors as $color): ?>
      <span class="block-intro__dot block-intro__dot--<?= $color ?>"></span>
    <?php endforeach ?>
  </div>
</div>
<?php endif ?>
