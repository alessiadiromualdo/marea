<?php
$useDropcap = $block->dropcap()->isEmpty() ? true : $block->dropcap()->toBool();

$applyDropcap = static function (string $html, bool $enabled): string {
  if ($html === '' || !$enabled) {
    return $html;
  }
  if (preg_match('/<h4\b[^>]*>/i', $html)) {
    return (string)preg_replace(
      '/(<\/h4>(?:\s*<ul\b[^>]*>.*?<\/ul>)?\s*<p\b[^>]*>\s*)(\p{L})/isu',
      '$1<span class="block-story__dropcap">$2</span>',
      $html
    );
  }
  if (preg_match('/<p\b[^>]*>/i', $html)) {
    return (string)preg_replace(
      '/(<p\b[^>]*>\s*)(\p{L})/u',
      '$1<span class="block-story__dropcap">$2</span>',
      $html,
      1
    );
  }
  return (string)preg_replace(
    '/^(\s*)(\p{L})/u',
    '$1<span class="block-story__dropcap">$2</span>',
    $html,
    1
  );
};

$normalizeStoryMarkdown = static function (string $md): string {
  $md = str_replace(["\r\n", "\r", "\u{00A0}"], ["\n", "\n", ' '], trim($md));
  if ($md === '') {
    return '';
  }

  $lines = explode("\n", $md);
  $blocks = [];
  $count = count($lines);

  for ($i = 0; $i < $count; $i++) {
    $line = trim($lines[$i]);
    if ($line === '') {
      continue;
    }

    // Mantiene righe consecutive di elenco (-, *, +, 1.) nello stesso blocco lista
    if (preg_match('/^(?:[-*+]|\d+\.)\s+/', $line)) {
      $listLines = [$line];
      while ($i + 1 < $count && preg_match('/^(?:[-*+]|\d+\.)\s+/', trim($lines[$i + 1]))) {
        $i++;
        $listLines[] = trim($lines[$i]);
      }
      $blocks[] = implode("\n", $listLines);
      continue;
    }

    // Mantiene righe consecutive di citazione (>) nello stesso blockquote
    if (str_starts_with($line, '>')) {
      $quoteLines = [$line];
      while ($i + 1 < $count && str_starts_with(trim($lines[$i + 1]), '>')) {
        $i++;
        $quoteLines[] = trim($lines[$i]);
      }
      $blocks[] = implode("\n", $quoteLines);
      continue;
    }

    $blocks[] = $line;
  }

  return implode("\n\n", $blocks);
};

$formatStoryHtml = static function (string $html): string {
  $html = trim($html);
  if ($html !== '') {
    // Mantiene esclusivamente spazi reali dal testo .md, evitando qualsiasi spazio unificatore (&nbsp;)
    $html = str_replace(["\u{00A0}", '&nbsp;', '&#160;', '&#xA0;', '&#xa0;'], ' ', $html);
  }
  if ($html !== '') {
    // Assegna ancore stabili agli atti (## -> h2)
    $actCounter = 0;
    $html = (string)preg_replace_callback(
      '/<h2\b([^>]*)>(.*?)<\/h2>/is',
      static function (array $matches) use (&$actCounter): string {
        $actCounter++;
        $attrs = (string)preg_replace('/\s+\bid\s*=\s*(?:"[^"]*"|\'[^\']*\')/i', '', $matches[1]);
        $anchor = 'story-atto-' . $actCounter;
        return '<h2' . $attrs . ' id="' . $anchor . '" data-story-anchor="' . $anchor . '">'
          . $matches[2]
          . '</h2>';
      },
      $html
    );

    // Divide "#### CAPITOLO X — Titolo" (o con "-" / "–") in etichetta sopra e sottotitolo centrato sotto
    // e assegna ancore stabili ai capitoli (#### -> h4)
    $chapterCounter = 0;
    $html = (string)preg_replace_callback(
      '/<h4\b([^>]*)>(.*?)<\/h4>/is',
      static function (array $matches) use (&$chapterCounter): string {
        $chapterCounter++;
        $attrs = (string)preg_replace('/\s+\bid\s*=\s*(?:"[^"]*"|\'[^\']*\')/i', '', $matches[1]);
        $anchor = 'story-capitolo-' . $chapterCounter;
        $inner = trim($matches[2]);
        $parts = preg_split('/(?:\s*(?:—|–|&mdash;|&ndash;)\s*|\s+-\s+)/u', $inner, 2);
        if (is_array($parts) && count($parts) === 2) {
          $label = trim($parts[0]);
          $subtitle = trim($parts[1]);
          return '<h4' . $attrs . ' id="' . $anchor . '" data-story-anchor="' . $anchor . '" class="block-story__chapter">'
            . '<span class="block-story__chapter-label">' . $label . '</span>'
            . '<span class="block-story__chapter-title">' . $subtitle . '</span>'
            . '</h4>';
        }
        return '<h4' . $attrs . ' id="' . $anchor . '" data-story-anchor="' . $anchor . '">' . $matches[2] . '</h4>';
      },
      $html
    );
  }
  return $html;
};

// Raccoglie i file .md binari dal campo del blocco oppure automaticamente dai File della pagina
$mdFiles = $block->storyFiles()->toFiles()->filterBy('extension', 'md');
if ($mdFiles->isEmpty()) {
  $mdFiles = $page->files()->filterBy('extension', 'md');
}

$versions = [];
foreach ($mdFiles as $mdFile) {
  $name = trim((string)$mdFile->name());
  if (!preg_match('/^[01]{1,5}$/', $name)) {
    continue;
  }
  $key = str_pad($name, 5, '0', STR_PAD_RIGHT);
  $rawMd = $normalizeStoryMarkdown((string)$mdFile->read());
  if ($rawMd === '') {
    continue;
  }
  $parsedHtml = $kirby->markdown($rawMd);
  $versions[$key] = $formatStoryHtml($parsedHtml);
}

// Fallback Storia Zero dal campo testo del blocco se 00000.md non è presente
$fallbackRaw = trim((string)$block->text()->value());
if (!isset($versions['00000']) && $fallbackRaw !== '') {
  $versions['00000'] = $formatStoryHtml($fallbackRaw);
}

ksort($versions);

$initialKey = isset($versions['00000'])
  ? '00000'
  : (array_key_first($versions) ?? '');

$initialHtml = $initialKey !== ''
  ? $applyDropcap($versions[$initialKey], $useDropcap)
  : '';
?>
<?php if ($initialHtml !== ''): ?>
<div
  class="block-story narrative-story"
  data-marea-story
  data-story-current="<?= esc($initialKey) ?>"
  data-story-dropcap="<?= $useDropcap ? 'true' : 'false' ?>"
>
  <div class="block-story__content" data-story-content>
    <?= $initialHtml ?>
  </div>
  <?php if (count($versions) > 1): ?>
    <script type="application/json" data-story-versions><?= json_encode($versions, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
  <?php endif ?>
</div>
<?php endif ?>
