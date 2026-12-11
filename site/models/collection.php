<?php

use Kirby\Cms\Page;
use Kirby\Cms\Pages;

class CollectionPage extends Page
{
  public function sortedItems(): Pages
  {
    $items = $this->children()->listed();
    $order = (string)$this->sortOrder()->or('date_asc')->value();

    if ($order === 'manual') {
      return $items;
    }

    $direction = $order === 'date_desc' ? 'desc' : 'asc';

    $withDate = $items->filter(fn (Page $item) => $item->date()->isNotEmpty());
    $withoutDate = $items->filter(fn (Page $item) => $item->date()->isEmpty());

    $sorted = $withDate->sortBy(
      fn (Page $item) => $item->date()->toTimestamp() ?? 0,
      $direction,
      fn (Page $item) => (int)($item->num() ?? PHP_INT_MAX),
      'asc'
    );

    return $sorted->add($withoutDate);
  }
}
