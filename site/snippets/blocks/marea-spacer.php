<?php
$size = $block->size()->or('medium')->value();
?>
<div class="block-spacer block-spacer--<?= esc($size) ?>" aria-hidden="true"></div>
