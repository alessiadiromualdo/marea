<?php

/**
 * Marea — Pallini inline tramite sintassi [colore]
 *
 * Trasforma i tag [yellow], [green], [red], [purple], [blue] (e gli equivalenti
 * italiani [giallo], [verde], [rosso], [viola], [azzurro]) nei nodi testuali
 * HTML in pallini colorati ancorati alla lettera/parola precedente, adattabili
 * a qualsiasi tipo e dimensione di testo.
 */
if (!function_exists('marea_render_dots')) {
  function marea_render_dots(string $html, array $options = []): string
  {
    if ($html === '' || strpos($html, '[') === false) {
      return $html;
    }

    $isIntro = (bool)($options['intro'] ?? false);

    $colorMap = [
      'yellow'  => 'yellow',
      'giallo'  => 'yellow',
      'green'   => 'green',
      'verde'   => 'green',
      'red'     => 'red',
      'rosso'   => 'red',
      'purple'  => 'purple',
      'viola'   => 'purple',
      'blue'    => 'blue',
      'azzurro' => 'blue',
    ];

    $driftDurations = ['3.1s', '3.8s', '2.9s', '4.2s', '3.5s', '3.3s', '4.0s', '2.8s', '3.7s', '3.4s'];
    $driftDelays    = ['-0.4s', '-1.7s', '-0.9s', '-2.5s', '-1.2s', '-2.1s', '-0.6s', '-1.9s', '-2.8s', '-1.4s'];
    $dotIndex = 0;

    $buildDot = static function (string $char, string $colorKey) use (
      $colorMap,
      $driftDurations,
      $driftDelays,
      $isIntro,
      &$dotIndex
    ): string {
      $key = strtolower($colorKey);
      $color = $colorMap[$key] ?? 'blue';
      $decodedChar = $char !== ''
        ? html_entity_decode($char, ENT_QUOTES | ENT_HTML5, 'UTF-8')
        : '';
      $isTall = $decodedChar !== '' && preg_match('/^[A-ZÀ-Übdfhiklt0-9]$/u', $decodedChar) === 1;
      $heightClass = $isTall ? 'marea-dot--tall' : 'marea-dot--short';
      $variant = ($dotIndex % 3) + 1;
      $driftVariant = ($dotIndex % 3) + 1;
      $dur = $driftDurations[$dotIndex % count($driftDurations)];
      $del = $driftDelays[$dotIndex % count($driftDelays)];
      $dotIndex++;

      $anchorClasses = 'marea-dot-anchor' . ($isIntro ? ' block-intro__anchor' : '');
      $dotClasses = 'marea-dot marea-dot--' . $color
        . ' ' . $heightClass
        . ' marea-dot--v' . $variant
        . ' marea-dot--drift' . $driftVariant;

      if ($isIntro) {
        $dotClasses .= ' block-intro__dot block-intro__dot--' . $color
          . ' block-intro__dot--' . ($isTall ? 'tall' : 'short')
          . ' block-intro__dot--v' . $variant
          . ' block-intro__dot--drift' . $driftVariant;
      }

      $coreClasses = 'marea-dot__core' . ($isIntro ? ' block-intro__dot-core' : '');

      return '<span class="' . $anchorClasses . '">'
        . $char
        . '<span class="' . $dotClasses
        . '" style="--drift-duration: ' . $dur . '; --drift-delay: ' . $del . '" aria-hidden="true">'
        . '<span class="' . $coreClasses . '"></span>'
        . '</span>'
        . '</span>';
    };

    $parts = preg_split('/(<[^>]+>)/u', $html, -1, PREG_SPLIT_DELIM_CAPTURE);
    if ($parts === false) {
      return $html;
    }

    $tagPattern = 'yellow|giallo|green|verde|red|rosso|purple|viola|blue|azzurro';

    foreach ($parts as $i => $part) {
      if ($part === '' || $part[0] === '<' || strpos($part, '[') === false) {
        continue;
      }

      // 1. Tag subito dopo un'entità HTML (es. &agrave;) o un singolo carattere non-spazio
      $part = (string)preg_replace_callback(
        '/(&(?:#[0-9]+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);|[^\s<>\[\]])\[(' . $tagPattern . ')\]/iu',
        static function (array $m) use ($buildDot): string {
          return $buildDot($m[1], $m[2]);
        },
        $part
      );

      // 2. Fallback: tag rimasto isolato (es. subito dopo un tag HTML chiuso come </em>[yellow])
      $part = (string)preg_replace_callback(
        '/\[(' . $tagPattern . ')\]/iu',
        static function (array $m) use ($buildDot): string {
          return $buildDot('', $m[1]);
        },
        $part
      );

      $parts[$i] = $part;
    }

    return implode('', $parts);
  }
}

Kirby::plugin('marea/dots', []);
