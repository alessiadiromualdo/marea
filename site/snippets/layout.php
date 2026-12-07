<?php
$layouts = ($field ?? $page->layout())->toLayouts();
?>
<?php if ($layouts->isNotEmpty()): ?>
  <div class="page-layouts">
    <?php foreach ($layouts as $layout): ?>
      <?php
      $allColumns = $layout->columns();
      $railColumn = null;
      $mainColumns = [];

      if ($allColumns->count() > 1 && $allColumns->last()?->width() === '1/24') {
        $railColumn = $allColumns->last();
        foreach ($allColumns as $idx => $col) {
          if ($col !== $railColumn) {
            $mainColumns[] = $col;
          }
        }
      } else {
        foreach ($allColumns as $col) {
          $mainColumns[] = $col;
        }
      }

      $usesThirds = false;
      foreach ($mainColumns as $col) {
        if (str_ends_with($col->width(), '/3')) {
          $usesThirds = true;
          break;
        }
      }

      $isMareaHalf = count($mainColumns) === 2
        && in_array(
          $mainColumns[0]->width() . ',' . $mainColumns[1]->width(),
          ['1/2,1/2', '1/3,2/3', '1/4,3/4'],
          true
        );

      $gridColumns = $usesThirds ? 3 : 8;
      $mainGridClasses = 'layout-grid'
        . ($usesThirds ? ' layout-grid--thirds' : '')
        . ($isMareaHalf ? ' layout-grid--marea-half' : '');
      $hasRailBlocks = $railColumn !== null && $railColumn->blocks()->isNotEmpty();
      ?>
      <section
        class="layout-row<?= $hasRailBlocks ? ' layout-row--has-rail' : '' ?>"
        id="<?= esc($layout->id()) ?>"
      >
        <div
          class="<?= $mainGridClasses ?>"
          style="--grid-columns: <?= $gridColumns ?>"
        >
          <?php foreach ($mainColumns as $column): ?>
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
        </div>

        <div class="layout-rail" data-layout-rail>
          <?php if ($hasRailBlocks): ?>
            <div class="layout-blocks layout-blocks--rail">
              <?php foreach ($railColumn->blocks() as $block): ?>
                <div class="layout-block layout-block--<?= esc($block->type()) ?>">
                  <?= $block ?>
                </div>
              <?php endforeach ?>
            </div>
          <?php endif ?>
        </div>
      </section>
    <?php endforeach ?>
  </div>
<?php else: ?>
  <section class="layout-row">
    <div class="layout-grid" style="--grid-columns: 8">
      <div class="layout-column" style="--span: 8">
        <h1 class="block-heading block-heading--h1"><?= $page->title()->html() ?></h1>
      </div>
    </div>
    <div class="layout-rail" data-layout-rail></div>
  </section>
<?php endif ?>
