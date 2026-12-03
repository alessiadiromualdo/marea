<?php

/**
 * Marea — Microtipografia italiana (niente vedove/orfane né parole corte a fine riga)
 *
 * Applica spazi unificatori (NBSP) nei nodi testuali HTML:
 * 1. Lega articoli, preposizioni, congiunzioni e monosillabi italiani (es. "da", "le", "e", "a", "il", "di", "un"...)
 *    alla parola successiva così non restino mai isolati a fine riga.
 * 2. Impedisce le righe vedove legando le ultime parole di ogni paragrafo.
 */
if (!function_exists('marea_typography')) {
  function marea_typography(string $html): string
  {
    if ($html === '') {
      return '';
    }

    $nbsp = "\u{00A0}";
    $shortWords = 'a|e|i|o|u|è|é|à|da|di|in|su|la|le|lo|il|un|al|ad|ed|se|ma|ne|né|ci|vi|si|ti|mi|li|ha|ho|fa|va|per|con|tra|fra|del|dal|nel|sul|col|gli|una|uno|dei|dai|nei|sui|che|chi|cui|non|più|già|qui|qua|ciò|poi|alla|alle|allo|agli|della|delle|dello|degli|dalla|dalle|dallo|dagli|nella|nelle|nello|negli|sulla|sulle|sullo|sugli';
    $shortPattern = '/(?<!\p{L})(' . $shortWords . ') +(?=\S)/iu';

    $processTextNodes = static function (string $fragment) use ($shortPattern, $nbsp): string {
      $parts = preg_split('/(<[^>]+>)/u', $fragment, -1, PREG_SPLIT_DELIM_CAPTURE);
      if ($parts === false) {
        return $fragment;
      }
      foreach ($parts as $i => $part) {
        if ($part === '' || $part[0] === '<') {
          continue;
        }
        $parts[$i] = preg_replace($shortPattern, '$1' . $nbsp, $part);
      }
      return implode('', $parts);
    };

    $preventWidow = static function (string $fragment) use ($nbsp): string {
      // Sostituisce l'ultimo spazio regolare prima della parola finale del paragrafo con NBSP
      $updated = preg_replace('/ +([^\s<]+(?:\s*<\/[^>]+>)*\s*)$/u', $nbsp . '$1', $fragment, 1);
      if ($updated === null) {
        return $fragment;
      }
      // Se la parola finale (esclusa punteggiatura) è molto corta (<= 6 caratteri), lega anche la penultima parola
      if (preg_match('/([^\s\x{00A0}<]+)\s*$/u', strip_tags($updated), $m)) {
        $tailWord = preg_replace('/[^\p{L}\p{N}]/u', '', $m[1]);
        if (mb_strlen((string)$tailWord, 'UTF-8') <= 6) {
          $updated2 = preg_replace('/ +([^\s<]+(?:\s*<\/[^>]+>)*\s*)$/u', $nbsp . '$1', $updated, 1);
          if ($updated2 !== null) {
            $updated = $updated2;
          }
        }
      }
      return $updated;
    };

    if (preg_match('/<p\b[^>]*>/i', $html)) {
      return (string)preg_replace_callback(
        '/(<p\b[^>]*>)(.*?)(<\/p>)/isu',
        static function (array $m) use ($processTextNodes, $preventWidow): string {
          $inner = $processTextNodes($m[2]);
          $inner = $preventWidow($inner);
          return $m[1] . $inner . $m[3];
        },
        $html
      );
    }

    return $preventWidow($processTextNodes($html));
  }
}

Kirby::plugin('marea/typography', []);
