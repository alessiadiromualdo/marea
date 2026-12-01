<?php
$layouts = ($field ?? $page->layout())->toLayouts();
?>
<?php if ($layouts->isNotEmpty()): ?>
  <div class="page-layouts">
    <?php foreach ($layouts as $layout): ?>
      <section class="layout-row layout-grid" id="<?= esc($layout->id()) ?>">
        <?php foreach ($layout->columns() as $column): ?>
          <div class="layout-column" style="--span: <?= $column->span(8) ?>">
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
  <section class="layout-row layout-grid">
    <div class="layout-column" style="--span: 8">
      <h1 class="block-heading block-heading--h1"><?= $page->title()->html() ?></h1>
    </div>
  </section>
<?php endif ?>
