<?php
/** @var \Kirby\Cms\Pages $items */
$items = $items ?? new \Kirby\Cms\Pages();
$columns = (int)($columns ?? 3);
if (!in_array($columns, [2, 3, 4], true)) {
  $columns = 3;
}
$parentCollection = $parentCollection ?? null;
$showLink = (bool)($showLink ?? false);
$linkLabel = (string)($linkLabel ?? '');
?>
<?php if ($items->isNotEmpty()): ?>
  <div class="collection-cards" style="--collection-columns: <?= $columns ?>">
    <?php foreach ($items as $item): ?>
      <?php
      $cover = $item->cover()->toFile() ?? $item->images()->first();
      $badgeText = trim($item->cardBadge()->or($item->cardDate())->value());
      $labelText = trim($item->cardLabel()->or($item->title())->value());
      ?>
      <article class="collection-card collection-card--incontri">
        <a class="collection-card__link" href="<?= esc($item->url()) ?>">
          <div class="collection-card__media">
            <?php if ($cover): ?>
              <img
                class="collection-card__img"
                src="<?= esc($cover->url()) ?>"
                alt="<?= esc($cover->alt()->or($item->title())->value()) ?>"
                loading="lazy"
              >
            <?php endif ?>

            <?php if ($badgeText !== ''): ?>
              <span class="collection-card__badge">
                <span class="collection-card__badge-text"><?= nl2br(esc($badgeText)) ?></span>
              </span>
            <?php endif ?>
          </div>

          <?php if ($labelText !== ''): ?>
            <div class="collection-card__label">
              <span class="collection-card__label-text"><?= nl2br(esc($labelText)) ?></span>
            </div>
          <?php endif ?>
        </a>
      </article>
    <?php endforeach ?>
  </div>

  <?php if ($showLink && $parentCollection): ?>
    <div class="collection-cards__footer">
      <a class="marea-button" href="<?= esc($parentCollection->url()) ?>">
        <?= esc($linkLabel !== '' ? $linkLabel : $parentCollection->title()->value()) ?>
      </a>
    </div>
  <?php endif ?>
<?php endif ?>
