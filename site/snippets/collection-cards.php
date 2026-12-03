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
      $rawColor = strtolower(trim($item->cardColor()->value()));
      $accent = in_array($rawColor, $palette, true)
        ? $rawColor
        : $palette[$idx % count($palette)];

      $cover = $item->cover()->toFile() ?? $item->images()->first();
      $date = trim($item->cardDate()->value());
      $meta = trim($item->cardMeta()->value());
      $excerpt = trim($item->cardExcerpt()->value());
      $idx++;
      ?>
      <article class="collection-card collection-card--<?= esc($accent) ?>">
        <a class="collection-card__link" href="<?= esc($item->url()) ?>">
          <div class="collection-card__top">
            <span class="collection-card__dot" aria-hidden="true"></span>
            <?php if ($date !== '' || $meta !== ''): ?>
              <div class="collection-card__meta">
                <?php if ($date !== ''): ?>
                  <span class="collection-card__date"><?= esc($date) ?></span>
                <?php endif ?>
                <?php if ($date !== '' && $meta !== ''): ?>
                  <span class="collection-card__sep" aria-hidden="true">·</span>
                <?php endif ?>
                <?php if ($meta !== ''): ?>
                  <span class="collection-card__place"><?= esc($meta) ?></span>
                <?php endif ?>
              </div>
            <?php endif ?>
          </div>

          <?php if ($cover): ?>
            <div class="collection-card__media">
              <img
                class="collection-card__img"
                src="<?= esc($cover->url()) ?>"
                alt="<?= esc($cover->alt()->or($item->title())->value()) ?>"
                loading="lazy"
              >
              <span class="collection-card__tint" aria-hidden="true"></span>
            </div>
          <?php endif ?>

          <div class="collection-card__body">
            <h3 class="collection-card__title"><?= $item->title()->html() ?></h3>
            <?php if ($excerpt !== ''): ?>
              <p class="collection-card__excerpt">
                <?= function_exists('marea_typography') ? marea_typography(nl2br(esc($excerpt))) : nl2br(esc($excerpt)) ?>
              </p>
            <?php endif ?>
          </div>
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
