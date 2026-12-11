<?php
$sourcePage = $block->collection()->toPage() ?? $page;
if (!$sourcePage) {
  return;
}

$items = $sourcePage->children()->listed();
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
