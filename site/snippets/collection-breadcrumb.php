<?php
/**
 * Link di navigazione (breadcrumb) per pagine Collection ed Elemento Collection.
 * - Su Collection: mostra "← <Pagina principale>" (es. "← Risma")
 * - Su Elemento Collection: mostra "← <Pagina principale> / <Collection>" (entrambi cliccabili),
 *   oppure "← <Collection>" se la collection non ha una pagina principale collegata.
 */

$isItem = $page->intendedTemplate()->name() === 'collection-item';
$collectionPage = $isItem ? $page->parent() : $page;

$hostPage = null;
if ($collectionPage) {
  $hostPage = $collectionPage->backPage()->toPage();

  if (!$hostPage && $collectionPage->parent()) {
    $hostPage = $collectionPage->parent();
  }

  if (!$hostPage) {
    foreach ($site->index() as $candidate) {
      if ($candidate->is($collectionPage) || $candidate->isDescendantOf($collectionPage)) {
        continue;
      }
      if ($candidate->layout()->isEmpty()) {
        continue;
      }
      foreach ($candidate->layout()->toLayouts() as $row) {
        foreach ($row->columns() as $col) {
          foreach ($col->blocks() as $block) {
            if ($block->type() === 'marea-collection-grid' && !$block->isHidden()) {
              $target = $block->collection()->toPage();
              if ($target && $target->is($collectionPage)) {
                $hostPage = $candidate;
                break 4;
              }
            }
          }
        }
      }
    }
  }
}

$links = [];
if ($hostPage && !$hostPage->is($page)) {
  $links[] = $hostPage;
}
if ($isItem && $collectionPage && !$collectionPage->is($page)) {
  $links[] = $collectionPage;
}
?>
<?php if (!empty($links)): ?>
  <nav class="collection-item__breadcrumb" aria-label="Navigazione">
    <?php foreach ($links as $i => $linkPage): ?>
      <?php if ($i > 0): ?>
        <span class="collection-item__breadcrumb-sep" aria-hidden="true">/</span>
      <?php endif ?>
      <a class="collection-item__back" href="<?= esc($linkPage->url()) ?>">
        <?php if ($i === 0): ?>
          <span aria-hidden="true">←</span>
        <?php endif ?>
        <?= $linkPage->title()->html() ?>
      </a>
    <?php endforeach ?>
  </nav>
<?php endif ?>
