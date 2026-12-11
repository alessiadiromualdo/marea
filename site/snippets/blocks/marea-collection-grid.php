<?php
$sourcePage = $block->collection()->toPage() ?? $page;
if (!$sourcePage) {
  return;
}

$items = method_exists($sourcePage, 'sortedItems')
  ? $sourcePage->sortedItems()
  : $sourcePage->children()->listed();
if ($items->isEmpty()) {
  return;
}

$limit = $block->limit()->toInt();
if ($limit > 0) {
  $items = $items->limit($limit);
}
?>
<div class="block-collection-grid">
  <?php snippet('collection-cards', [
    'items' => $items,
  ]) ?>
</div>
