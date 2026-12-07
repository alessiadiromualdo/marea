<?php
$parent = $page->parent();
$hasLayout = $page->layout()->toLayouts()->isNotEmpty();
$cover = $page->cover()->toFile() ?? $page->images()->first();
$date = trim($page->cardDate()->value());
$meta = trim($page->cardMeta()->value());
$excerpt = trim($page->cardExcerpt()->value());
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
    <?php if ($parent): ?>
      <div class="collection-item__breadcrumb">
        <a class="collection-item__back" href="<?= esc($parent->url()) ?>">
          <span aria-hidden="true">←</span> <?= $parent->title()->html() ?>
        </a>
      </div>
    <?php endif ?>

    <?php if ($hasLayout): ?>
      <?php snippet('layout', ['field' => $page->layout()]) ?>
    <?php else: ?>
      <article class="layout-row layout-grid collection-item__fallback" style="--grid-columns: 8">
        <div class="layout-column" style="--span: 8">
          <h1 class="block-heading block-heading--section">
            <span class="block-heading__bullet" aria-hidden="true"></span>
            <span class="block-heading__label"><?= $page->title()->html() ?></span>
          </h1>

          <?php if ($date !== '' || $meta !== ''): ?>
            <p class="collection-item__meta">
              <?= esc(trim($date . ($date !== '' && $meta !== '' ? ' · ' : '') . $meta)) ?>
            </p>
          <?php endif ?>

          <?php if ($cover): ?>
            <figure class="block-image collection-item__cover">
              <div class="block-image__frame">
                <img src="<?= esc($cover->url()) ?>" alt="<?= esc($cover->alt()->or($page->title())->value()) ?>">
              </div>
            </figure>
          <?php endif ?>

          <?php if ($excerpt !== ''): ?>
            <div class="block-text collection-item__excerpt">
              <p><?= function_exists('marea_typography') ? marea_typography(nl2br(esc($excerpt))) : nl2br(esc($excerpt)) ?></p>
            </div>
          <?php endif ?>
        </div>
      </article>
    <?php endif ?>
  </main>

  <?= js(['assets/js/marea-layout.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-layout.js'), 'assets/js/marea-chart.js', 'assets/js/marea-slider.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-slider.js'), 'assets/js/marea-diagram.js', 'assets/js/marea-layers.js'], ['defer' => true]) ?>
</body>
</html>
