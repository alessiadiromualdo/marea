<?php
$level = $block->level()->or('h1')->value();
$align = $block->align()->or('left')->value();
$rendered = $block->text()->html()->value();
if ($rendered !== '' && function_exists('marea_render_dots')) {
  $rendered = marea_render_dots($rendered);
}
?>
<?php if ($block->text()->isNotEmpty()): ?>
  <?php if ($level === 'section'): ?>
    <h2 class="block-heading block-heading--section align-<?= esc($align) ?>">
      <span class="block-heading__bullet" aria-hidden="true"></span>
      <span class="block-heading__label"><?= $rendered ?></span>
    </h2>
  <?php else: ?>
    <?php
    if (!in_array($level, ['h1', 'h2', 'h3'], true)) {
      $level = 'h1';
    }
    ?>
    <<?= $level ?> class="block-heading block-heading--<?= esc($level) ?> align-<?= esc($align) ?>">
      <?= $rendered ?>
    </<?= $level ?>>
  <?php endif ?>
<?php endif ?>
