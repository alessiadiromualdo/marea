<?php
$homePage = $site->homePage();
$storiaPage = $kirby->page('page://dcciokq58pcquinl') ?? $site->find('marea-storia');
$isHomePage = $page->isHomePage();
$isStoriaPage = $storiaPage && $page->is($storiaPage);
$siteLogo = $isStoriaPage ? $site->logo()->toFile() : null;
?>
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $page->isHomePage() ? $site->title()->html() : $page->title()->html() . ' | ' . $site->title()->html() ?></title>
  <?= css(['assets/css/fonts.css', 'assets/css/style.css?v=' . filemtime(kirby()->root('index') . '/assets/css/style.css')]) ?>
  <script>(function(){try{var t=sessionStorage.getItem('marea-storia-transition');if(!t)return;var p=t.split(':'),ts=Number(p[1]||0);if(ts&&Date.now()-ts<4000&&!matchMedia('(prefers-reduced-motion:reduce)').matches){var back=p[0]==='left';if('onpagereveal' in window){document.documentElement.classList.add(back?'storia-vt-back':'storia-vt-forward');}else{document.documentElement.classList.add(back?'is-entering-storia-back':'is-entering-storia');}}sessionStorage.removeItem('marea-storia-transition');}catch(e){}})();</script>
</head>
<body<?= $isStoriaPage ? ' class="page--storia"' : '' ?>>
  <?php if ($isStoriaPage): ?>
    <header class="storia-header" role="banner">
      <div class="storia-header__logo">
        <?php if ($siteLogo): ?>
          <img
            class="storia-header__logo-img"
            src="<?= esc($siteLogo->url()) ?>"
            alt="<?= esc($siteLogo->alt()->or($site->title())->value()) ?>"
          >
        <?php endif ?>
      </div>
      <div
        class="storia-progress"
        role="progressbar"
        aria-label="Avanzamento di lettura"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="0"
        data-storia-progress
      >
        <div class="storia-progress__bar" data-storia-progress-bar></div>
      </div>
    </header>
  <?php else: ?>
    <header class="site-header">
      <?php snippet('menu') ?>
    </header>
  <?php endif ?>

  <main class="site-main">
    <?php snippet('layout', ['field' => $page->layout()]) ?>
  </main>

  <?php if ($isHomePage && $storiaPage): ?>
    <?php snippet('storia-edge', ['side' => 'right', 'targetPage' => $storiaPage]) ?>
  <?php elseif ($isStoriaPage && $homePage): ?>
    <?php snippet('storia-edge', ['side' => 'left', 'targetPage' => $homePage]) ?>
  <?php endif ?>

  <?= js(['assets/js/marea-layout.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-layout.js'), 'assets/js/marea-chart.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-chart.js'), 'assets/js/marea-slider.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-slider.js'), 'assets/js/marea-diagram.js', 'assets/js/marea-layers.js'], ['defer' => true]) ?>
</body>
</html>
