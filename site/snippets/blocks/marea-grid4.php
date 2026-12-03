<?php
$cards = [];

if ($block->schede()->isNotEmpty()) {
  foreach ($block->schede()->toStructure()->limit(4) as $item) {
    $cards[] = [
      'subtitle' => $item->sottotitolo()->value(),
      'text'     => $item->testo()->value(),
    ];
  }
}

// Retrocompatibilità con eventuali blocchi salvati con i vecchi campi card1..card4
if (empty($cards)) {
  for ($i = 1; $i <= 4; $i++) {
    $sub = $block->content()->get('card' . $i . 'subtitle')->value();
    $txt = $block->content()->get('card' . $i . 'text')->value();
    if ($sub !== '' || $txt !== '') {
      $cards[] = [
        'subtitle' => $sub,
        'text'     => $txt,
      ];
    }
  }
}
?>
<?php if (!empty($cards)): ?>
<div class="block-grid4">
  <?php foreach ($cards as $card): ?>
    <article class="block-grid4__card">
      <?php if ($card['subtitle'] !== ''): ?>
        <h3 class="block-grid4__subtitle"><?= esc($card['subtitle']) ?></h3>
      <?php endif ?>
      <?php if ($card['text'] !== ''): ?>
        <div class="block-grid4__text">
          <?= function_exists('marea_typography') ? marea_typography($card['text']) : $card['text'] ?>
        </div>
      <?php endif ?>
    </article>
  <?php endforeach ?>
</div>
<?php endif ?>
