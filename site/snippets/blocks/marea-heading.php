<?php
$level = $block->level()->or('h1')->value();
$align = $block->align()->or('left')->value();
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <?php if ($level === 'section'): ?>
    <h2 class="block-heading block-heading--section align-<?= esc($align) ?>">
      <span class="block-heading__bullet" aria-hidden="true"></span>
      <span class="block-heading__label"><?= $block->text()->html() ?></span>
    </h2>
  <?php else: ?>
    <?php
    if (!in_array($level, ['h1', 'h2', 'h3'], true)) {
      $level = 'h1';
    }
    ?>
    <<?= $level ?> class="block-heading block-heading--<?= esc($level) ?> align-<?= esc($align) ?>">
      <?= $block->text()->html() ?>
    </<?= $level ?>>
  <?php endif ?>
<?php endif ?>
