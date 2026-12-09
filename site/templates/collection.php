<?php
$items = $page->children()->listed();
$columns = (int)$page->collectionColumns()->or('3')->value();

$hasInlineGrid = false;
foreach ($page->layout()->toLayouts() as $layoutRow) {
  foreach ($layoutRow->columns() as $col) {
    foreach ($col->blocks() as $block) {
      if ($block->type() === 'marea-collection-grid' && !$block->isHidden()) {
        $hasInlineGrid = true;
        break 3;
      }
    }
  }
}
?>
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $page->title()->html() . ' | ' . $site->title()->html() ?></title>
  <?= css(['assets/css/fonts.css', 'assets/css/style.css?v=' . filemtime(kirby()->root('index') . '/assets/css/style.css')]) ?>
  <script>(function(){try{var t=sessionStorage.getItem('marea-storia-transition');if(!t)return;var p=t.split(':'),ts=Number(p[1]||0);if(ts&&Date.now()-ts<3000&&!matchMedia('(prefers-reduced-motion:reduce)').matches){document.documentElement.classList.add(p[0]==='left'?'is-entering-storia-back':'is-entering-storia');}sessionStorage.removeItem('marea-storia-transition');}catch(e){}})();</script>
</head>
<body>
  <header class="site-header">
    <?php snippet('menu') ?>
  </header>

  <main class="site-main">
    <?php if ($page->layout()->toLayouts()->isNotEmpty()): ?>
      <?php snippet('layout', ['field' => $page->layout()]) ?>
    <?php else: ?>
      <header class="collection-header">
        <h1 class="block-heading block-heading--h1"><?= $page->title()->html() ?></h1>
      </header>
    <?php endif ?>

    <?php if (!$hasInlineGrid && $items->isNotEmpty()): ?>
      <section class="collection-archive" aria-label="<?= $page->title()->html() ?>">
        <?php snippet('collection-cards', [
          'items'   => $items,
          'columns' => $columns,
        ]) ?>
      </section>
    <?php endif ?>
  </main>

  <?= js(['assets/js/marea-layout.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-layout.js'), 'assets/js/marea-chart.js', 'assets/js/marea-slider.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-slider.js'), 'assets/js/marea-diagram.js', 'assets/js/marea-layers.js'], ['defer' => true]) ?>
</body>
</html>
