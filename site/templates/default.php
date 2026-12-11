<?php
$homePage = $site->homePage();
$storiaPage = $kirby->page('page://dcciokq58pcquinl') ?? $site->find('marea-storia');
$isHomePage = $page->isHomePage();
$isStoriaPage = $storiaPage && $page->is($storiaPage);
$siteLogo = $isStoriaPage ? $site->logo()->toFile() : null;
$bodyClasses = ['page--' . $page->slug()];
if ($isHomePage) {
  $bodyClasses[] = 'page--home';
}
if ($isStoriaPage) {
  $bodyClasses[] = 'page--storia';
}
$bodyClassAttr = implode(' ', array_unique($bodyClasses));
?>
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $page->isHomePage() ? $site->title()->html() : $page->title()->html() . ' | ' . $site->title()->html() ?></title>
  <?= css(['assets/css/fonts.css', 'assets/css/style.css?v=' . filemtime(kirby()->root('index') . '/assets/css/style.css')]) ?>
</head>
<body class="<?= esc($bodyClassAttr) ?>">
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

  <?= js(['assets/js/marea-layout.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-layout.js'), 'assets/js/marea-chart.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-chart.js'), 'assets/js/marea-slider.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-slider.js'), 'assets/js/marea-diagram.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-diagram.js'), 'assets/js/marea-layers.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-layers.js'), 'assets/js/marea-story.js?v=' . filemtime(kirby()->root('index') . '/assets/js/marea-story.js')], ['defer' => true]) ?>
</body>
</html>
