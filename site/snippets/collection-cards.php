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

$palette = ['yellow', 'green', 'red', 'purple', 'blue'];
?>
<?php if ($items->isNotEmpty()): ?>
  <div class="collection-cards" style="--collection-columns: <?= $columns ?>">
    <?php $idx = 0; ?>
    <?php foreach ($items as $item): ?>
      <?php
      $rawColor = strtolower(trim((string)$item->cardColor()->value()));
      $accent = in_array($rawColor, $palette, true)
        ? $rawColor
        : $palette[$idx % count($palette)];

      $cover = $item->cover()->toFile() ?? $item->images()->first();
      $badgeText = trim((string)$item->cardBadge()->or($item->cardDate())->value());
      $badgeSmallText = trim((string)$item->cardBadgeSmall()->value());
      $labelText = trim((string)$item->cardExcerpt()->or($item->cardLabel())->or($item->title())->value());
      $rawAlign = strtolower(trim((string)$item->cardExcerptAlign()->or('center')->value()));
      $labelAlign = in_array($rawAlign, ['left', 'center', 'right'], true) ? $rawAlign : 'center';
      $showLabelBullet = $item->cardExcerptBullet()->toBool();
      $isSelected = $item->isOpen();
      $idx++;
      ?>
      <article class="collection-card collection-card--<?= esc($accent) ?><?= $isSelected ? ' is-selected' : '' ?>">
        <a class="collection-card__link" href="<?= esc($item->url()) ?>"<?= $isSelected ? ' aria-current="page"' : '' ?>>
          <div class="collection-card__media">
            <?php if ($cover): ?>
              <img
                class="collection-card__img"
                src="<?= esc($cover->url()) ?>"
                alt="<?= esc($cover->alt()->or($item->title())->value()) ?>"
                loading="lazy"
              >
              <span class="collection-card__tint" aria-hidden="true"></span>
            <?php endif ?>

            <?php if ($badgeSmallText !== '' || $badgeText !== ''): ?>
              <div class="collection-card__badges">
                <?php if ($badgeSmallText !== ''): ?>
                  <span class="collection-card__badge collection-card__badge--sm">
                    <span class="collection-card__badge-text"><?= nl2br(esc($badgeSmallText)) ?></span>
                  </span>
                <?php endif ?>
                <?php if ($badgeText !== ''): ?>
                  <span class="collection-card__badge">
                    <span class="collection-card__badge-text"><?= nl2br(esc($badgeText)) ?></span>
                  </span>
                <?php endif ?>
              </div>
            <?php endif ?>
          </div>

          <?php if ($labelText !== ''): ?>
            <div class="collection-card__label collection-card__label--<?= esc($labelAlign) ?>">
              <?php if ($showLabelBullet): ?>
                <span class="collection-card__label-bullet" aria-hidden="true"></span>
              <?php endif ?>
              <span class="collection-card__label-text">
                <?= nl2br(esc($labelText)) ?>
              </span>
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
