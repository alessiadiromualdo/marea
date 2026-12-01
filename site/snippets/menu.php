<?php
$menuItems = $site->menu()->toStructure();
?>
<?php if ($menuItems->isNotEmpty()): ?>
<nav class="site-header__nav" aria-label="Menu principale">
  <ul class="site-header__list">
    <?php foreach ($menuItems as $item): ?>
      <?php
      $url = $item->link()->toUrl();
      if (!$url) {
        continue;
      }
      $linkedPage = $item->link()->toPage();
      $isActive = $linkedPage !== null && $linkedPage->isOpen();
      $isDisplay = ($linkedPage !== null && $linkedPage->isHomePage())
        || strtolower(trim($item->label()->value())) === 'marea';
      $openInNewTab = $item->newTab()->toBool();
      ?>
      <li class="site-header__item<?= $isActive ? ' is-active' : '' ?>">
        <a
          class="site-header__link<?= $isDisplay ? ' site-header__link--display' : ' site-header__link--text' ?><?= $isActive ? ' is-active' : '' ?>"
          href="<?= esc($url) ?>"<?= $isActive ? ' aria-current="page"' : '' ?><?= $openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '' ?>
        ><?= $item->label()->html() ?></a>
      </li>
    <?php endforeach ?>
  </ul>
</nav>
<?php endif ?>
