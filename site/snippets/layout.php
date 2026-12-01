<?php
$layouts = ($field ?? $page->layout())->toLayouts();
?>
<?php if ($layouts->isNotEmpty()): ?>
  <div class="page-layouts">
    <?php foreach ($layouts as $layout): ?>
      <?php
      $usesThirds = false;
      foreach ($layout->columns() as $col) {
        if (str_ends_with($col->width(), '/3')) {
          $usesThirds = true;
          break;
        }
      }
      $gridColumns = $usesThirds ? 3 : 8;
      ?>
      <section
        class="layout-row layout-grid<?= $usesThirds ? ' layout-grid--thirds' : '' ?>"
        id="<?= esc($layout->id()) ?>"
        style="--grid-columns: <?= $gridColumns ?>"
      >
        <?php foreach ($layout->columns() as $column): ?>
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
