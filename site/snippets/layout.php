<?php
$layouts = ($field ?? $page->layout())->toLayouts();
?>
<?php if ($layouts->isNotEmpty()): ?>
  <div class="page-layouts">
    <?php foreach ($layouts as $layout): ?>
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
        && in_array(
          $columns->nth(0)?->width() . ',' . $columns->nth(1)?->width(),
          ['1/2,1/2', '1/3,2/3', '1/4,3/4'],
          true
        );

      $isMareaOffsetTwo = $columns->count() === 3
        && ($columns->nth(0)?->width() . ',' . $columns->nth(1)?->width() . ',' . $columns->nth(2)?->width()) === '1/2,1/4,1/4';

      $gridColumns = $usesThirds ? 3 : 8;
      $rowClasses = 'layout-row layout-grid'
        . ($usesThirds ? ' layout-grid--thirds' : '')
        . ($isMareaHalf ? ' layout-grid--marea-half' : '')
        . ($isMareaOffsetTwo ? ' layout-grid--marea-offset-2' : '');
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
