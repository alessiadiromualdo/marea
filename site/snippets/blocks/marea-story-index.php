<?php
$indexTitle = $block->title()->or('Marea')->value();

// Raccoglie i file .md della storia (prima dall'eventuale blocco marea-story nella pagina, poi dai File della pagina)
$mdFiles = null;
foreach ($page->layout()->toLayouts() as $layoutRow) {
  foreach ($layoutRow->columns() as $col) {
    foreach ($col->blocks() as $b) {
      if ($b->type() === 'marea-story' && !$b->isHidden()) {
        $candidate = $b->storyFiles()->toFiles()->filterBy('extension', 'md');
        if ($candidate->isNotEmpty()) {
          $mdFiles = $candidate;
          break 3;
        }
      }
    }
  }
}

if (!$mdFiles || $mdFiles->isEmpty()) {
  $mdFiles = $page->files()->filterBy('extension', 'md');
}

$binaryFiles = [];
$fallbackMd = null;
foreach ($mdFiles as $mdFile) {
  if ($fallbackMd === null) {
    $fallbackMd = $mdFile;
  }
  $name = trim((string)$mdFile->name());
  if (preg_match('/^[01]{1,5}$/', $name)) {
    $key = str_pad($name, 5, '0', STR_PAD_RIGHT);
    $binaryFiles[$key] = $mdFile;
  }
}

ksort($binaryFiles);
$sourceFile = $binaryFiles['00000'] ?? (reset($binaryFiles) ?: $fallbackMd);

$acts = [];
if ($sourceFile) {
  $rawMd = str_replace(["\r\n", "\r", "\u{00A0}"], ["\n", "\n", ' '], (string)$sourceFile->read());
  $lines = explode("\n", $rawMd);

  $actCounter = 0;
  $chapterCounter = 0;
  $currentActIdx = -1;
  $expectActName = false;
  $expectChapterName = false;

  foreach ($lines as $line) {
    $trimmed = trim($line);
    if ($trimmed === '') {
      continue;
    }

    // ## Atto (eventualmente seguito da ### Nome dell'atto)
    if (preg_match('/^##(?!#)\s+(.+)$/u', $trimmed, $m)) {
      $actCounter++;
      $rawAct = trim($m[1]);
      $actLabel = $rawAct;
      $actName = '';

      $actParts = preg_split('/(?:\s*(?:—|–)\s*|\s+-\s+)/u', $rawAct, 2);
      if (is_array($actParts) && count($actParts) === 2) {
        $actLabel = trim($actParts[0]);
        $actName = trim($actParts[1]);
      }

      $acts[] = [
        'anchor'   => 'story-atto-' . $actCounter,
        'label'    => $actLabel,
        'name'     => $actName,
        'chapters' => [],
      ];
      $currentActIdx = count($acts) - 1;
      $expectActName = ($actName === '');
      $expectChapterName = false;
      continue;
    }

    // ### Nome corrispondente dell'atto subito dopo ##
    if (preg_match('/^###(?!#)\s+(.+)$/u', $trimmed, $m)) {
      if ($expectActName && $currentActIdx >= 0 && $acts[$currentActIdx]['name'] === '') {
        $acts[$currentActIdx]['name'] = trim($m[1]);
      }
      $expectActName = false;
      $expectChapterName = false;
      continue;
    }

    // #### Capitolo — Nome corrispondente (oppure seguito da "- Nome corrispondente" sulla riga successiva)
    if (preg_match('/^####(?!#)\s+(.+)$/u', $trimmed, $m)) {
      $chapterCounter++;
      $rawChapter = trim($m[1]);
      $chapterLabel = $rawChapter;
      $chapterName = '';

      $chapterParts = preg_split('/(?:\s*(?:—|–)\s*|\s+-\s+)/u', $rawChapter, 2);
      if (is_array($chapterParts) && count($chapterParts) === 2) {
        $chapterLabel = trim($chapterParts[0]);
        $chapterName = trim($chapterParts[1]);
      }

      if ($currentActIdx < 0) {
        $acts[] = [
          'anchor'   => '',
          'label'    => '',
          'name'     => '',
          'chapters' => [],
        ];
        $currentActIdx = count($acts) - 1;
      }

      $acts[$currentActIdx]['chapters'][] = [
        'anchor' => 'story-capitolo-' . $chapterCounter,
        'label'  => $chapterLabel,
        'name'   => $chapterName,
      ];
      $expectActName = false;
      $expectChapterName = ($chapterName === '');
      continue;
    }

    // - Sottotitolo del capitolo subito dopo ####
    if ($expectChapterName && preg_match('/^-\s+(.+)$/u', $trimmed, $m)) {
      $lastChapterIdx = $currentActIdx >= 0 ? count($acts[$currentActIdx]['chapters']) - 1 : -1;
      if ($lastChapterIdx >= 0 && $acts[$currentActIdx]['chapters'][$lastChapterIdx]['name'] === '') {
        $acts[$currentActIdx]['chapters'][$lastChapterIdx]['name'] = trim($m[1]);
      }
      $expectChapterName = false;
      continue;
    }

    $expectActName = false;
    $expectChapterName = false;
  }
}
?>
<?php if (!empty($acts)): ?>
<nav class="block-story-index" aria-label="Indice della storia" data-story-index>
  <button
    type="button"
    class="block-story-index__toggle"
    aria-expanded="false"
    aria-controls="story-index-panel"
    aria-label="Apri indice della storia"
    data-story-index-toggle
  ></button>

  <div class="block-story-index__panel" id="story-index-panel" data-story-index-panel>
    <div class="block-story-index__panel-inner">
      <a
        href="#top"
        class="block-story-index__title"
        data-story-index-top
      ><?= esc($indexTitle) ?></a>

      <ol class="block-story-index__acts">
        <?php foreach ($acts as $act): ?>
          <li class="block-story-index__act">
            <?php if ($act['label'] !== ''): ?>
              <a
                href="#<?= esc($act['anchor']) ?>"
                class="block-story-index__act-link"
                data-story-target="<?= esc($act['anchor']) ?>"
              ><span class="block-story-index__act-label"><?= esc($act['label']) ?></span><?php if ($act['name'] !== ''): ?><span class="block-story-index__sep" aria-hidden="true"> — </span><span class="block-story-index__act-name"><?= esc($act['name']) ?></span><?php endif ?></a>
            <?php endif ?>

            <?php if (!empty($act['chapters'])): ?>
              <ol class="block-story-index__chapters">
                <?php foreach ($act['chapters'] as $chapter): ?>
                  <li class="block-story-index__chapter">
                    <a
                      href="#<?= esc($chapter['anchor']) ?>"
                      class="block-story-index__chapter-link"
                      data-story-target="<?= esc($chapter['anchor']) ?>"
                    ><span class="block-story-index__chapter-label"><?= esc($chapter['label']) ?></span><?php if ($chapter['name'] !== ''): ?><span class="block-story-index__sep" aria-hidden="true"> — </span><span class="block-story-index__chapter-name"><?= esc($chapter['name']) ?></span><?php endif ?></a>
                  </li>
                <?php endforeach ?>
              </ol>
            <?php endif ?>
          </li>
        <?php endforeach ?>
      </ol>
    </div>
  </div>
  <div class="block-story-index__wheel" data-story-wheel aria-label="Selettore indice della storia">
    <div class="block-story-index__wheel-lens" aria-hidden="true"></div>
    <div class="block-story-index__wheel-track" data-story-wheel-track>
      <button
        type="button"
        class="block-story-index__wheel-item block-story-index__wheel-item--title"
        data-story-wheel-item
        data-story-target="top"
      ><?= esc($indexTitle) ?></button>
      <?php foreach ($acts as $act): ?>
        <?php if ($act['label'] !== ''): ?>
          <button
            type="button"
            class="block-story-index__wheel-item block-story-index__wheel-item--act"
            data-story-wheel-item
            data-story-target="<?= esc($act['anchor']) ?>"
          ><?= esc($act['label']) ?><?php if ($act['name'] !== ''): ?> — <?= esc($act['name']) ?><?php endif ?></button>
        <?php endif ?>
        <?php foreach ($act['chapters'] as $chapter): ?>
          <button
            type="button"
            class="block-story-index__wheel-item block-story-index__wheel-item--chapter"
            data-story-wheel-item
            data-story-target="<?= esc($chapter['anchor']) ?>"
          ><?= esc($chapter['label']) ?><?php if ($chapter['name'] !== ''): ?> — <?= esc($chapter['name']) ?><?php endif ?></button>
        <?php endforeach ?>
      <?php endforeach ?>
    </div>
  </div>
</nav>
<?php endif ?>
