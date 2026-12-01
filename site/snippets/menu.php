<?php
$menuItems = $site->menu()->toStructure();
?>
<?php if ($menuItems->isNotEmpty()): ?>
<nav class="site-menu" aria-label="Menu principale">
  <ul>
    <?php foreach ($menuItems as $item): ?>
      <?php
      $url = $item->link()->toUrl();
      if (!$url) {
        continue;
      }
      $linkedPage = $item->link()->toPage();
      $isActive = $linkedPage !== null && $linkedPage->isOpen();
      $openInNewTab = $item->newTab()->toBool();
      ?>
      <li>
        <a href="<?= esc($url) ?>"<?= $isActive ? ' aria-current="page"' : '' ?><?= $openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '' ?>><?= $item->label()->html() ?></a>
      </li>
    <?php endforeach ?>
  </ul>
</nav>
<?php endif ?>
