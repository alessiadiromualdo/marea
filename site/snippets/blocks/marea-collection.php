<?php
$collectionPage = $block->collection()->toPage();
if (!$collectionPage) {
  return;
}

$items = $collectionPage->children()->listed();
$limit = $block->limit()->toInt();
if ($limit > 0) {
  $items = $items->limit($limit);
}

$columns = (int)$block->columns()->or('3')->value();
$showLink = $block->showLink()->toBool();
$linkLabel = $block->linkLabel()->or('Vedi ' . $collectionPage->title()->value())->value();
?>
<div class="block-collection">
  <?php snippet('collection-cards', [
    'items'            => $items,
    'columns'          => $columns,
    'parentCollection' => $collectionPage,
    'showLink'         => $showLink,
    'linkLabel'        => $linkLabel,
  ]) ?>
</div>
