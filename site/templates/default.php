<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $page->title()->html() ?> | <?= $site->title()->html() ?></title>
  <?= css(['assets/css/fonts.css', 'assets/css/style.css']) ?>
</head>
<body>
  <header>
    <?php snippet('menu') ?>
  </header>

  <main>
    <h1><?= $page->title()->html() ?></h1>
  </main>
</body>
</html>
