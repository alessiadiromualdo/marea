<?php
$topDots = [
  ['x' => '1%',  'color' => 'yellow'],
  ['x' => '5%',  'color' => 'blue'],
  ['x' => '14%', 'color' => 'green'],
  ['x' => '19%', 'color' => 'red'],
  ['x' => '32%', 'color' => 'purple'],
  ['x' => '38%', 'color' => 'yellow'],
  ['x' => '44%', 'color' => 'blue'],
  ['x' => '56%', 'color' => 'red'],
  ['x' => '61%', 'color' => 'green'],
  ['x' => '71%', 'color' => 'purple'],
  ['x' => '79%', 'color' => 'yellow'],
  ['x' => '90%', 'color' => 'blue'],
  ['x' => '96%', 'color' => 'red'],
];

$bottomDots = [
  ['x' => '3%',  'color' => 'purple'],
  ['x' => '11%', 'color' => 'red'],
  ['x' => '16%', 'color' => 'yellow'],
  ['x' => '26%', 'color' => 'blue'],
  ['x' => '35%', 'color' => 'green'],
  ['x' => '41%', 'color' => 'purple'],
  ['x' => '52%', 'color' => 'yellow'],
  ['x' => '64%', 'color' => 'blue'],
  ['x' => '70%', 'color' => 'red'],
  ['x' => '77%', 'color' => 'green'],
  ['x' => '86%', 'color' => 'purple'],
  ['x' => '95%', 'color' => 'yellow'],
];
?>
<?php if ($block->text()->isNotEmpty()): ?>
<div class="block-intro">
  <div class="block-intro__band block-intro__band--top" aria-hidden="true">
    <?php foreach ($topDots as $dot): ?>
      <span
        class="block-intro__dot block-intro__dot--<?= $dot['color'] ?>"
        style="--x: <?= $dot['x'] ?>"
      ></span>
    <?php endforeach ?>
  </div>

  <p class="block-intro__text"><?= nl2br($block->text()->html()) ?></p>

  <div class="block-intro__band block-intro__band--bottom" aria-hidden="true">
    <?php foreach ($bottomDots as $dot): ?>
      <span
        class="block-intro__dot block-intro__dot--<?= $dot['color'] ?>"
        style="--x: <?= $dot['x'] ?>"
      ></span>
    <?php endforeach ?>
  </div>
</div>
<?php endif ?>
