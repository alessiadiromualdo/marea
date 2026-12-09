<?php
$layouts = ($field ?? $page->layout())->toLayouts();
$layoutList = $layouts->values();
$imageCounts = [];
foreach ($layoutList as $idx => $l) {
  $count = 0;
  foreach ($l->columns() as $col) {
    foreach ($col->blocks() as $b) {
      if ($b->type() === 'marea-image' && !$b->isHidden()) {
        $count++;
      }
    }
  }
  $imageCounts[$idx] = $count;
}
?>
<?php if ($layouts->isNotEmpty()): ?>
  <div class="page-layouts">
    <?php foreach ($layoutList as $idx => $layout): ?>
      <?php
      $columns = $layout->columns();
      $usesThirds = false;
      foreach ($columns as $col) {
        if (str_ends_with($col->width(), '/3')) {
          $usesThirds = true;
          break;
        }
      }
      $isMareaHalf = $columns->count() === 2
        && ($columns->nth(0)?->width() . ',' . $columns->nth(1)?->width()) === '1/4,3/4';

      $hasEqualImages = $imageCounts[$idx] >= 2
        || ($imageCounts[$idx] === 1 && (($imageCounts[$idx - 1] ?? 0) >= 2 || ($imageCounts[$idx + 1] ?? 0) >= 2));

      $gridColumns = $usesThirds ? 3 : 8;
      $rowClasses = 'layout-row layout-grid'
        . ($usesThirds ? ' layout-grid--thirds' : '')
        . ($isMareaHalf ? ' layout-grid--marea-half' : '')
        . ($hasEqualImages ? ' layout-row--equal-images' : '');
      ?>
      <section
        class="<?= $rowClasses ?>"
        id="<?= esc($layout->id()) ?>"
        style="--grid-columns: <?= $gridColumns ?>"
      >
        <?php foreach ($columns as $column): ?>
          <div class="layout-column" style="--span: <?= $column->span($gridColumns) ?>">
            <div class="layout-blocks">
              <?php foreach ($column->blocks() as $block): ?>
                <div class="layout-block layout-block--<?= esc($block->type()) ?>">
                  <?= $block ?>
                </div>
              <?php endforeach ?>
            </div>
          </div>
        <?php endforeach ?>
      </section>
    <?php endforeach ?>
  </div>
<?php else: ?>
  <section class="layout-row layout-grid" style="--grid-columns: 8">
    <div class="layout-column" style="--span: 8">
      <h1 class="block-heading block-heading--h1"><?= $page->title()->html() ?></h1>
    </div>
  </section>
<?php endif ?>
