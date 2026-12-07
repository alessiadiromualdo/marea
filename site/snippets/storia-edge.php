<?php
$storiaPage = $kirby->page('page://zuf1b4ilppfvhigg') ?? $site->find('marea-storia');
if (!$storiaPage || $page->is($storiaPage)) {
  return;
}
?>
<div class="marea-storia-portal" data-storia-portal>
  <div class="marea-storia-portal__spacer" aria-hidden="true"></div>
  <a
    class="marea-storia-edge"
    href="<?= esc($storiaPage->url()) ?>"
    aria-label="<?= esc($storiaPage->title()->value()) ?>"
    title="<?= esc($storiaPage->title()->value()) ?>"
    data-storia-trigger
  ></a>
</div>
