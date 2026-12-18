/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   - Convivenza multi-layer: unisce automaticamente i layer attivi su 00000
     quando non esiste un file combinato, oppure attribuisce i colori al file combinato
   - Colori simultanei per tutti i layer attivi
   - Layout a riposo 100% inline (zero problemi di kerning e a-capo)
   - Transizione di ricomposizione/scomposizione fluida: FLIP parola per parola
     con misurazione Range sub-pixel e interruzione continua senza stacchi
   ========================================================================== */

(() => {
  const LAYER_ORDER = ['emozioni', 'ambientazione', 'animali', 'meteo', 'esoterismo'];
  const LAYER_COLORS = {
    emozioni: '#FF6666',
    ambientazione: '#FFF176',
    animali: '#83E6A0',
    meteo: '#80BFFF',
    esoterismo: '#C49AFF',
  };

  const TEXT_DIFF_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote']);
  const VIEWPORT_BUFFER = 220;
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function layersToBinary(activeLayers) {
    const activeSet = new Set((activeLayers || []).map((k) => String(k).toLowerCase()));
    return LAYER_ORDER.map((key) => (activeSet.has(key) ? '1' : '0')).join('');
  }

  function singleLayerBinary(layerKey) {
    return LAYER_ORDER.map((k) => (k === layerKey ? '1' : '0')).join('');
  }

  function extractBlocks(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    const blocks = Array.from(tmp.children);
    if (blocks.length > 0) {
      return blocks.map((el) => ({
        tag: el.tagName.toLowerCase(),
        text: el.textContent || '',
        html: el.innerHTML || '',
        outerHTML: el.outerHTML || '',
        anchor: el.getAttribute('data-story-anchor') || el.id || '',
        isChapter: el.classList.contains('block-story__chapter'),
      }));
    }
    const text = (tmp.textContent || '').trim();
    return text ? [{ tag: 'p', text, html: tmp.innerHTML, outerHTML: `<p>${tmp.innerHTML}</p>` }] : [];
  }

  function extractWords(text) {
    return (text || '').trim().split(/\s+/).filter(Boolean);
  }

  function wordStem(word) {
    return (word || '').toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  }

  // Separa la prima lettera (capolettera) dal resto del testo del paragrafo iniziale di capitolo
  function splitDropcapFromText(text) {
    const match = (text || '').match(/^\s*(\p{L})([\s\S]*)$/u);
    if (!match) {
      return { cap: '', rest: text || '' };
    }
    return { cap: match[1], rest: match[2] || '' };
  }

  // Determina quali paragrafi ricevono il capolettera:
  // se presenti capitoli (h4), il primo paragrafo dopo ogni h4; altrimenti il primo paragrafo del blocco
  function getDropcapParagraphIndices(blocks, enabled) {
    const indices = new Set();
    if (!enabled || !Array.isArray(blocks) || blocks.length === 0) {
      return indices;
    }
    const hasH4 = blocks.some((b) => b.tag === 'h4');
    if (hasH4) {
      let awaitingChapterP = false;
      for (let i = 0; i < blocks.length; i++) {
        const tag = blocks[i].tag;
        if (tag === 'h4') {
          awaitingChapterP = true;
        } else if (awaitingChapterP && tag === 'p') {
          indices.add(i);
          awaitingChapterP = false;
        } else if (awaitingChapterP && /^h[1-6]$/.test(tag)) {
          awaitingChapterP = false;
        }
      }
      return indices;
    }
    const firstPIdx = blocks.findIndex((b) => b.tag === 'p');
    if (firstPIdx >= 0) {
      indices.add(firstPIdx);
    }
    return indices;
  }

  // Diff LCS a livello di parola
  function computeWordDiff(oldWords, newWords) {
    const n = oldWords.length;
    const m = newWords.length;

    let start = 0;
    while (start < n && start < m && oldWords[start] === newWords[start]) {
      start++;
    }
    let endOld = n - 1;
    let endNew = m - 1;
    while (endOld >= start && endNew >= start && oldWords[endOld] === newWords[endNew]) {
      endOld--;
      endNew--;
    }

    const prefix = [];
    for (let k = 0; k < start; k++) {
      prefix.push({ type: 'equal', value: newWords[k] });
    }

    const suffix = [];
    for (let k = endNew + 1; k < m; k++) {
      suffix.push({ type: 'equal', value: newWords[k] });
    }

    const a = oldWords.slice(start, endOld + 1);
    const b = newWords.slice(start, endNew + 1);

    if (a.length === 0 && b.length === 0) {
      return prefix.concat(suffix);
    }
    if (a.length === 0) {
      return prefix.concat(b.map((w) => ({ type: 'insert', value: w })), suffix);
    }
    if (b.length === 0) {
      return prefix.concat(a.map((w) => ({ type: 'delete', value: w })), suffix);
    }

    if (a.length * b.length > 220000) {
      return prefix.concat(
        a.map((w) => ({ type: 'delete', value: w })),
        b.map((w) => ({ type: 'insert', value: w })),
        suffix
      );
    }

    const cols = b.length + 1;
    const dp = new Uint16Array((a.length + 1) * cols);

    for (let i = a.length - 1; i >= 0; i--) {
      const rowOffset = i * cols;
      const nextRowOffset = (i + 1) * cols;
      for (let j = b.length - 1; j >= 0; j--) {
        if (a[i] === b[j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    const middle = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        middle.push({ type: 'equal', value: b[j] });
        i++;
        j++;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
        middle.push({ type: 'delete', value: a[i] });
        i++;
      } else {
        middle.push({ type: 'insert', value: b[j] });
        j++;
      }
    }
    while (i < a.length) {
      middle.push({ type: 'delete', value: a[i] });
      i++;
    }
    while (j < b.length) {
      middle.push({ type: 'insert', value: b[j++] });
    }

    return prefix.concat(middle, suffix);
  }

  // Estrae gli hunk di modifica di un singolo layer rispetto al testo base
  function extractHunks(baseWords, layerWords, layerKey) {
    const ops = computeWordDiff(baseWords, layerWords);
    const hunks = [];
    let baseIdx = 0;
    let k = 0;

    while (k < ops.length) {
      if (ops[k].type === 'equal') {
        baseIdx++;
        k++;
        continue;
      }
      const start = baseIdx;
      const words = [];
      while (k < ops.length && ops[k].type !== 'equal') {
        if (ops[k].type === 'delete') {
          baseIdx++;
        } else {
          words.push(ops[k].value);
        }
        k++;
      }
      hunks.push({ start, end: baseIdx, words, layer: layerKey });
    }

    return hunks;
  }

  // Unisce N layer attivi sul testo base preservando l'attribuzione colore di ogni parola
  function mergeLayersOntoBase(baseWords, layerEntries) {
    const insertionsAt = new Map();
    const replacements = [];

    for (let li = 0; li < layerEntries.length; li++) {
      const { layer, words } = layerEntries[li];
      const hunks = extractHunks(baseWords, words, layer);
      for (let hi = 0; hi < hunks.length; hi++) {
        const h = hunks[hi];
        if (h.start === h.end) {
          if (!insertionsAt.has(h.start)) insertionsAt.set(h.start, []);
          insertionsAt.get(h.start).push(h);
        } else {
          replacements.push(h);
        }
      }
    }

    const result = [];
    let pos = 0;

    const emitInsertionsAt = (idx) => {
      const list = insertionsAt.get(idx);
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        const h = list[i];
        for (let w = 0; w < h.words.length; w++) {
          result.push({ value: h.words[w], layer: h.layer });
        }
      }
    };

    while (pos <= baseWords.length) {
      emitInsertionsAt(pos);
      if (pos >= baseWords.length) break;

      const overlapping = replacements.filter((h) => h.start <= pos && h.end > pos);
      if (overlapping.length === 0) {
        result.push({ value: baseWords[pos], layer: null });
        pos++;
        continue;
      }

      if (overlapping.length === 1) {
        const h = overlapping[0];
        for (let w = 0; w < h.words.length; w++) {
          result.push({ value: h.words[w], layer: h.layer });
        }
        for (let inner = pos + 1; inner < h.end; inner++) {
          emitInsertionsAt(inner);
        }
        pos = h.end;
        continue;
      }

      // Più layer modificano la stessa parola base: cerca di far convivere estensione + sostituzione
      let maxEnd = pos + 1;
      for (let i = 0; i < overlapping.length; i++) {
        if (overlapping[i].end > maxEnd) maxEnd = overlapping[i].end;
      }

      const baseStem = wordStem(baseWords[pos]);
      const extenders = [];
      const replacers = [];

      for (let i = 0; i < overlapping.length; i++) {
        const h = overlapping[i];
        if (h.words.length > 1 && baseStem && wordStem(h.words[0]) === baseStem) {
          extenders.push(h);
        } else {
          replacers.push(h);
        }
      }

      if (replacers.length > 0) {
        const primary = replacers[replacers.length - 1];
        for (let w = 0; w < primary.words.length; w++) {
          let val = primary.words[w];
          if (w === primary.words.length - 1 && extenders.length > 0) {
            // Se c'è un'estensione che trasforma il punto finale in virgola, adatta la punteggiatura
            const extPunct = extenders[0].words[0].match(/[,;:]+$/);
            if (extPunct && /[.!?]+$/.test(val)) {
              val = val.replace(/[.!?]+$/, extPunct[0]);
            }
          }
          result.push({ value: val, layer: primary.layer });
        }
        for (let ei = 0; ei < extenders.length; ei++) {
          const ext = extenders[ei];
          for (let w = 1; w < ext.words.length; w++) {
            result.push({ value: ext.words[w], layer: ext.layer });
          }
        }
      } else {
        // Tutti i layer estendono la stessa parola base: tieni la parola + tutte le aggiunte
        const firstExt = extenders[0];
        for (let w = 0; w < firstExt.words.length; w++) {
          result.push({ value: firstExt.words[w], layer: firstExt.layer });
        }
        for (let ei = 1; ei < extenders.length; ei++) {
          const ext = extenders[ei];
          for (let w = 1; w < ext.words.length; w++) {
            result.push({ value: ext.words[w], layer: ext.layer });
          }
        }
      }

      for (let inner = pos + 1; inner < maxEnd; inner++) {
        emitInsertionsAt(inner);
      }
      pos = maxEnd;
    }

    return result;
  }

  // Attribuisce i colori ai token di un file combinato esplicito (es. 11000.md) confrontandolo con 00000 e i singoli layer
  function attributeCombinedTokens(baseWords, combinedWords, singleLayerEntries) {
    const diffBase = computeWordDiff(baseWords, combinedWords);
    const layerWordSets = singleLayerEntries.map(({ layer, words }) => {
      const ops = computeWordDiff(baseWords, words);
      const added = new Set();
      for (let i = 0; i < ops.length; i++) {
        if (ops[i].type === 'insert') {
          added.add(ops[i].value);
        }
      }
      return { layer, added };
    });

    const tokens = [];
    let lastAttributedLayer = singleLayerEntries.length > 0 ? singleLayerEntries[0].layer : null;

    for (let i = 0; i < diffBase.length; i++) {
      const op = diffBase[i];
      if (op.type === 'delete') continue;
      if (op.type === 'equal') {
        tokens.push({ value: op.value, layer: null });
        continue;
      }

      let matchedLayer = null;
      for (let li = 0; li < layerWordSets.length; li++) {
        if (layerWordSets[li].added.has(op.value)) {
          matchedLayer = layerWordSets[li].layer;
          break;
        }
      }
      const assigned = matchedLayer || lastAttributedLayer;
      if (matchedLayer) lastAttributedLayer = matchedLayer;
      tokens.push({ value: op.value, layer: assigned });
    }

    return tokens;
  }

  function applyDropcapToElement(firstParagraph) {
    if (!firstParagraph || firstParagraph.querySelector('.block-story__dropcap')) return;

    const walker = document.createTreeWalker(firstParagraph, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const match = node.nodeValue && node.nodeValue.match(/^(\s*)(\p{L})/u);
      if (match) {
        const leading = match[1];
        const firstChar = match[2];
        const rest = node.nodeValue.slice(leading.length + firstChar.length);

        const frag = document.createDocumentFragment();
        if (leading) frag.appendChild(document.createTextNode(leading));

        const cap = document.createElement('span');
        cap.className = 'block-story__dropcap';
        cap.textContent = firstChar;
        frag.appendChild(cap);

        if (rest) frag.appendChild(document.createTextNode(rest));
        node.parentNode.replaceChild(frag, node);
        break;
      }
    }
  }

  function applyDropcapToStaticHtml(container) {
    const firstParagraph = container.querySelector('p');
    if (firstParagraph) {
      applyDropcapToElement(firstParagraph);
    }
  }

  function createStaticBlockElement(blockData, isFirstParagraphWithDropcap) {
    const holder = document.createElement('div');
    holder.innerHTML = blockData.outerHTML;
    const el = holder.firstElementChild;
    if (el && isFirstParagraphWithDropcap) {
      applyDropcapToElement(el);
    }
    return el;
  }

  // Appende una lista di token inline raggruppati per layer -> kerning e a-capo 100% nativi
  function appendGroupedTokens(container, items, hasCap, startsWithSpace) {
    const groups = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const needsLeadingSpace = i > 0 || (hasCap && startsWithSpace);
      const prev = groups.length > 0 ? groups[groups.length - 1] : null;
      if (prev && prev.layer === item.layer) {
        prev.words.push(item.value);
      } else {
        groups.push({
          layer: item.layer,
          words: [item.value],
          leadingSpace: needsLeadingSpace,
        });
      }
    }

    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      const text = (group.leadingSpace ? ' ' : '') + group.words.join(' ');

      if (!group.layer) {
        container.appendChild(document.createTextNode(text));
        continue;
      }

      const span = document.createElement('span');
      span.className = 'story-layer-span';
      span.style.setProperty('--story-layer-color', LAYER_COLORS[group.layer] || 'var(--color-ink)');
      span.textContent = text;
      container.appendChild(span);
    }
  }

  // Abbina le operazioni di diff preservando le parole invariate nello stem (es. "vivi." -> "vivi,")
  function pairDiffOps(ops, oldTokens, newTokens) {
    const paired = [];
    let oi = 0;
    let ni = 0;
    let k = 0;
    let insertHunkId = 0;
    let deleteHunkId = 0;

    while (k < ops.length) {
      if (ops[k].type === 'equal') {
        paired.push({
          kind: 'equal',
          oldIdx: oi,
          newIdx: ni,
          token: newTokens[ni],
          oldLayer: oldTokens[oi] ? oldTokens[oi].layer : null,
        });
        oi++;
        ni++;
        k++;
        continue;
      }

      const dels = [];
      const ins = [];
      while (k < ops.length && ops[k].type !== 'equal') {
        if (ops[k].type === 'delete') {
          dels.push({ oldIdx: oi, token: oldTokens[oi] });
          oi++;
        } else {
          ins.push({ newIdx: ni, token: newTokens[ni] });
          ni++;
        }
        k++;
      }

      const matchedInsForDel = new Map();
      const usedIns = new Set();
      let lastInsPos = -1;

      if (dels.length > 0 && ins.length > 0) {
        for (let di = 0; di < dels.length; di++) {
          const dStem = wordStem(dels[di].token.value);
          if (!dStem) continue;
          for (let ii = lastInsPos + 1; ii < ins.length; ii++) {
            if (usedIns.has(ii)) continue;
            if (wordStem(ins[ii].token.value) === dStem) {
              matchedInsForDel.set(di, ii);
              usedIns.add(ii);
              lastInsPos = ii;
              break;
            }
          }
        }
      }

      let delOrder = 0;
      const hasUnmatchedDel = dels.length > matchedInsForDel.size;
      const curDelHunk = hasUnmatchedDel ? deleteHunkId++ : -1;
      for (let di = 0; di < dels.length; di++) {
        if (matchedInsForDel.has(di)) {
          const ii = matchedInsForDel.get(di);
          paired.push({
            kind: 'equal',
            oldIdx: dels[di].oldIdx,
            newIdx: ins[ii].newIdx,
            token: ins[ii].token,
            oldLayer: dels[di].token.layer,
          });
        } else {
          paired.push({
            kind: 'delete',
            oldIdx: dels[di].oldIdx,
            token: dels[di].token,
            hunkIdx: curDelHunk,
            idxInHunk: delOrder++,
          });
        }
      }

      let insOrder = 0;
      const hasUnmatchedIns = ins.length > usedIns.size;
      const curInsHunk = hasUnmatchedIns ? insertHunkId++ : -1;
      for (let ii = 0; ii < ins.length; ii++) {
        if (usedIns.has(ii)) continue;
        paired.push({
          kind: 'insert',
          newIdx: ins[ii].newIdx,
          token: ins[ii].token,
          hunkIdx: curInsHunk,
          idxInHunk: insOrder++,
        });
      }
    }

    return paired;
  }

  // Calibra l'offset sub-pixel tra il box assoluto di .story-word e il rect reale dei glifi (Range)
  function measureGlyphOffset(blockEl) {
    const probe = document.createElement('span');
    probe.className = 'story-word story-measure-probe';
    probe.setAttribute('aria-hidden', 'true');
    probe.textContent = 'H';
    blockEl.appendChild(probe);

    const spanRect = probe.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(probe.firstChild);
    const textRect = range.getClientRects()[0] || range.getBoundingClientRect();

    blockEl.removeChild(probe);
    return {
      x: textRect.left - spanRect.left,
      y: textRect.top - spanRect.top,
    };
  }

  // Misura le coordinate esatte (viewport) di ogni parola di un blocco senza alterare il DOM inline
  function measureBlockWordRects(blockEl) {
    const textNodes = [];
    const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (
          parent &&
          (parent.closest('.block-story__dropcap') ||
            parent.closest('.story-stage') ||
            parent.closest('.story-measure-probe'))
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.length > 0) {
        textNodes.push(node);
      }
    }

    const rects = [];
    const range = document.createRange();
    let inWord = false;
    let startNode = null;
    let startOffset = 0;
    let endNode = null;
    let endOffset = 0;

    const flushWord = () => {
      if (!inWord || !startNode || !endNode) return;
      range.setStart(startNode, startOffset);
      range.setEnd(endNode, endOffset);
      const r = range.getClientRects()[0] || range.getBoundingClientRect();
      rects.push({
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      });
      inWord = false;
      startNode = null;
      endNode = null;
    };

    for (let ni = 0; ni < textNodes.length; ni++) {
      const tNode = textNodes[ni];
      const str = tNode.nodeValue;
      for (let ci = 0; ci < str.length; ci++) {
        const isSpace = /\s/.test(str[ci]);
        if (isSpace) {
          if (inWord) flushWord();
        } else {
          if (!inWord) {
            inWord = true;
            startNode = tNode;
            startOffset = ci;
          }
          endNode = tNode;
          endOffset = ci + 1;
        }
      }
    }
    if (inWord) flushWord();

    return rects;
  }

  // Se una transizione viene interrotta a metà, cattura la posizione visiva corrente delle parole sullo stage
  function captureLiveStageWordRects(blockEl, glyphOffset) {
    const stage = blockEl.querySelector(':scope > .story-stage');
    if (!stage) return null;
    const words = stage.querySelectorAll('[data-token-idx]');
    if (!words.length) return null;

    const rects = [];
    for (let i = 0; i < words.length; i++) {
      const wEl = words[i];
      const idx = Number(wEl.dataset.tokenIdx);
      if (!Number.isFinite(idx)) continue;
      const r = wEl.getBoundingClientRect();
      rects[idx] = {
        left: r.left + glyphOffset.x,
        top: r.top + glyphOffset.y,
        width: r.width,
        height: r.height,
      };
    }
    return rects;
  }

  function initMareaStory(root = document) {
    const storyBlocks = root.querySelectorAll('[data-marea-story]');
    if (!storyBlocks.length) return;

    storyBlocks.forEach((storyEl) => {
      if (storyEl.dataset.mareaReady === '1') return;
      storyEl.dataset.mareaReady = '1';

      const contentEl = storyEl.querySelector('[data-story-content]');
      const versionsScript = storyEl.querySelector('[data-story-versions]');
      if (!contentEl || !versionsScript) return;

      let versions = {};
      try {
        versions = JSON.parse(versionsScript.textContent || '{}');
      } catch {
        return;
      }

      const rawBlockCache = new Map();
      function getRawBlocks(key) {
        if (!rawBlockCache.has(key)) {
          rawBlockCache.set(key, extractBlocks(versions[key] || ''));
        }
        return rawBlockCache.get(key);
      }

      const useDropcap = storyEl.dataset.storyDropcap !== 'false';
      const baseKey = Object.prototype.hasOwnProperty.call(versions, '00000')
        ? '00000'
        : (Object.keys(versions)[0] || '');
      const baseBlocks = baseKey ? getRawBlocks(baseKey) : [];

      // Cache degli stati risolti (inclusi merge multi-layer e attribuzione colore per ogni parola)
      const stateCache = new Map();

      function buildState(targetBits) {
        if (stateCache.has(targetBits)) {
          return stateCache.get(targetBits);
        }

        const activeLayerKeys = [];
        for (let i = 0; i < 5; i++) {
          if (targetBits[i] === '1') {
            activeLayerKeys.push(LAYER_ORDER[i]);
          }
        }

        // Nessun layer attivo -> Storia Zero pulita
        if (activeLayerKeys.length === 0) {
          const dropcapIndices = getDropcapParagraphIndices(baseBlocks, useDropcap);
          const blocks = baseBlocks.map((b, bIdx) => {
            const isChapter = Boolean(b.isChapter);
            const isTextDiff = TEXT_DIFF_TAGS.has(b.tag) && !isChapter;
            const hasDropcap = isTextDiff && dropcapIndices.has(bIdx);
            const split = hasDropcap ? splitDropcapFromText(b.text) : { cap: '', rest: b.text };
            const words = isTextDiff ? extractWords(split.rest) : [];
            return {
              tag: b.tag,
              outerHTML: b.outerHTML,
              anchor: b.anchor || '',
              isChapter,
              isStatic: true,
              cap: isTextDiff ? split.cap : '',
              capLayer: null,
              startsWithSpace: isTextDiff && /^\s/.test(split.rest),
              tokens: words.map((w) => ({ value: w, layer: null })),
              plainText: b.text,
            };
          });
          const state = { key: targetBits, blocks, hasActiveLayers: false };
          stateCache.set(targetBits, state);
          return state;
        }

        const hasExplicitCombined = Object.prototype.hasOwnProperty.call(versions, targetBits);
        const explicitBlocks = hasExplicitCombined ? getRawBlocks(targetBits) : null;

        // Layer singoli disponibili tra quelli attivi
        const availableSingleLayers = activeLayerKeys
          .map((layer) => ({ layer, binKey: singleLayerBinary(layer) }))
          .filter((item) => Object.prototype.hasOwnProperty.call(versions, item.binKey))
          .map((item) => ({ layer: item.layer, blocks: getRawBlocks(item.binKey) }));

        const refBlocks = explicitBlocks || baseBlocks;
        const baseDropcapIndices = getDropcapParagraphIndices(baseBlocks, useDropcap);
        const refDropcapIndices = getDropcapParagraphIndices(refBlocks, useDropcap);

        const resolvedBlocks = refBlocks.map((refB, bIdx) => {
          const baseB = baseBlocks[bIdx] && baseBlocks[bIdx].tag === refB.tag ? baseBlocks[bIdx] : null;
          const isTextDiff = TEXT_DIFF_TAGS.has(refB.tag) && !refB.isChapter;

          if (!isTextDiff || !baseB) {
            return {
              tag: refB.tag,
              outerHTML: refB.outerHTML,
              anchor: refB.anchor || (baseB ? baseB.anchor : '') || '',
              isChapter: Boolean(refB.isChapter),
              isStatic: true,
              cap: '',
              capLayer: null,
              startsWithSpace: false,
              tokens: [],
              plainText: refB.text,
            };
          }

          const isFirstBaseP = baseDropcapIndices.has(bIdx);
          const isFirstRefP = refDropcapIndices.has(bIdx);
          const baseSplit = isFirstBaseP ? splitDropcapFromText(baseB.text) : { cap: '', rest: baseB.text };
          const baseWords = extractWords(baseSplit.rest);

          // Raccoglie le parole dei singoli layer per questo blocco
          const layerEntriesForBlock = [];
          let cap = baseSplit.cap;
          let capLayer = null;

          for (let li = 0; li < availableSingleLayers.length; li++) {
            const { layer, blocks: lBlocks } = availableSingleLayers[li];
            const lb = lBlocks[bIdx];
            if (!lb || lb.tag !== refB.tag) continue;
            const lSplit = isFirstRefP ? splitDropcapFromText(lb.text) : { cap: '', rest: lb.text };
            if (isFirstRefP && lSplit.cap && lSplit.cap !== baseSplit.cap) {
              cap = lSplit.cap;
              capLayer = layer;
            }
            if (lb.text !== baseB.text) {
              layerEntriesForBlock.push({ layer, words: extractWords(lSplit.rest) });
            }
          }

          let tokens;
          let startsWithSpace = /^\s/.test(baseSplit.rest);

          if (hasExplicitCombined) {
            const expSplit = isFirstRefP ? splitDropcapFromText(refB.text) : { cap: '', rest: refB.text };
            if (isFirstRefP && expSplit.cap) {
              cap = expSplit.cap;
              if (expSplit.cap !== baseSplit.cap && !capLayer) {
                capLayer = activeLayerKeys[activeLayerKeys.length - 1];
              }
            }
            startsWithSpace = /^\s/.test(expSplit.rest);
            const expWords = extractWords(expSplit.rest);
            if (refB.text === baseB.text) {
              tokens = expWords.map((w) => ({ value: w, layer: null }));
            } else if (activeLayerKeys.length === 1) {
              const singleLayer = activeLayerKeys[0];
              const ops = computeWordDiff(baseWords, expWords);
              tokens = [];
              for (let k = 0; k < ops.length; k++) {
                if (ops[k].type === 'delete') continue;
                tokens.push({
                  value: ops[k].value,
                  layer: ops[k].type === 'insert' ? singleLayer : null,
                });
              }
            } else {
              tokens = attributeCombinedTokens(baseWords, expWords, layerEntriesForBlock);
            }
          } else {
            // Merge automatico dei layer singoli attivi sul testo base
            if (layerEntriesForBlock.length === 0) {
              tokens = baseWords.map((w) => ({ value: w, layer: null }));
            } else {
              tokens = mergeLayersOntoBase(baseWords, layerEntriesForBlock);
            }
          }

          const hasAnyColor = Boolean(capLayer) || tokens.some((t) => t.layer !== null);
          const plainText =
            (cap ? cap + (startsWithSpace ? ' ' : '') : '') + tokens.map((t) => t.value).join(' ');

          return {
            tag: refB.tag,
            outerHTML: refB.outerHTML,
            anchor: refB.anchor || baseB.anchor || '',
            isChapter: false,
            isStatic: !hasAnyColor && refB.text === baseB.text,
            cap,
            capLayer,
            startsWithSpace,
            tokens,
            plainText,
          };
        });

        const state = { key: targetBits, blocks: resolvedBlocks, hasActiveLayers: true };
        stateCache.set(targetBits, state);
        return state;
      }

      // Costruisce un blocco pronto (statico o con span colore inline già visibili)
      function renderBlockElement(blockState, isFirstParagraph, wrapReal = false) {
        if (blockState.isChapter || (blockState.isStatic && !wrapReal)) {
          return createStaticBlockElement(blockState, !blockState.isChapter && isFirstParagraph && useDropcap);
        }

        const el = document.createElement(blockState.tag);
        if (blockState.anchor) {
          el.id = blockState.anchor;
          el.setAttribute('data-story-anchor', blockState.anchor);
        }
        if (blockState.cap) {
          const capEl = document.createElement('span');
          capEl.className = 'block-story__dropcap';
          if (blockState.capLayer) {
            capEl.classList.add('block-story__dropcap--tinted');
            capEl.style.setProperty('--story-layer-color', LAYER_COLORS[blockState.capLayer] || 'var(--color-ink)');
          }
          capEl.textContent = blockState.cap;
          el.appendChild(capEl);
        }

        const targetContainer = wrapReal ? document.createElement('span') : el;
        if (wrapReal) {
          targetContainer.className = 'story-block__real';
        }

        appendGroupedTokens(targetContainer, blockState.tokens, Boolean(blockState.cap), blockState.startsWithSpace);

        if (wrapReal) {
          el.appendChild(targetContainer);
        }
        return el;
      }

      let currentKey = storyEl.dataset.storyCurrent || baseKey || '00000';
      let currentState = buildState(currentKey);
      let cleanupTimers = [];
      let pendingRafs = [];
      let activeStages = [];

      function finishStages() {
        for (let i = 0; i < activeStages.length; i++) {
          const { blockEl, stageEl } = activeStages[i];
          if (blockEl) {
            blockEl.classList.remove('story-block--animating');
          }
          if (stageEl && stageEl.parentNode) {
            stageEl.parentNode.removeChild(stageEl);
          }
        }
        activeStages = [];
      }

      function clearPending() {
        cleanupTimers.forEach((id) => window.clearTimeout(id));
        cleanupTimers = [];
        pendingRafs.forEach((id) => window.cancelAnimationFrame(id));
        pendingRafs = [];
        finishStages();
      }

      function renderInstantState(targetState) {
        contentEl.classList.remove('is-layers-settled');
        const frag = document.createDocumentFragment();
        const dropcapIndices = getDropcapParagraphIndices(targetState.blocks, useDropcap);
        targetState.blocks.forEach((b, bIdx) => {
          const el = renderBlockElement(b, dropcapIndices.has(bIdx), false);
          if (el) frag.appendChild(el);
        });
        contentEl.innerHTML = '';
        contentEl.appendChild(frag);
        currentState = targetState;
        currentKey = targetState.key;
        storyEl.dataset.storyCurrent = targetState.key;
        if (targetState.hasActiveLayers) {
          cleanupTimers.push(
            window.setTimeout(() => {
              contentEl.classList.add('is-layers-settled');
            }, 1800)
          );
        }
      }

      function tokensSignature(blockState) {
        if (!blockState) return '';
        return `${blockState.cap}|${blockState.capLayer || ''}|${blockState.tokens
          .map((t) => `${t.value}:${t.layer || ''}`)
          .join(' ')}`;
      }

      function transitionToBits(targetBits) {
        if (!targetBits || targetBits === currentKey) {
          return;
        }

        const oldState = currentState;
        const newState = buildState(targetBits);

        if (reduceMotionQuery.matches) {
          clearPending();
          renderInstantState(newState);
          return;
        }

        const oldBlocks = oldState.blocks;
        const newBlocks = newState.blocks;
        const newDropcapIndices = getDropcapParagraphIndices(newBlocks, useDropcap);

        // Step 0: misura posizioni correnti (inclusi stage in corso per interruzioni 100% continue)
        const vh = window.innerHeight || 800;
        const currentChildren = Array.from(contentEl.children);
        const visibleIndices = new Set();
        const oldBlockRects = new Map();
        const oldWordRectsMap = new Map();
        let anchorIdx = -1;
        let anchorOldTop = 0;

        for (let bIdx = 0; bIdx < currentChildren.length; bIdx++) {
          const child = currentChildren[bIdx];
          const rect = child.getBoundingClientRect();
          if (anchorIdx === -1 && rect.bottom > 0 && rect.top < vh) {
            anchorIdx = bIdx;
            anchorOldTop = rect.top;
          }
          if (rect.bottom >= -VIEWPORT_BUFFER && rect.top <= vh + VIEWPORT_BUFFER) {
            visibleIndices.add(bIdx);
            oldBlockRects.set(bIdx, rect);
          }
        }

        // Determina quali blocchi visibili cambiano davvero e misura le coordinate delle parole prima del cambio
        const changedIndices = new Set();
        visibleIndices.forEach((bIdx) => {
          const newB = newBlocks[bIdx];
          const oldB = oldBlocks[bIdx];
          if (
            newB &&
            oldB &&
            !newB.isChapter &&
            !oldB.isChapter &&
            oldB.tag === newB.tag &&
            TEXT_DIFF_TAGS.has(newB.tag) &&
            tokensSignature(oldB) !== tokensSignature(newB)
          ) {
            changedIndices.add(bIdx);
            const child = currentChildren[bIdx];
            if (child) {
              let liveRects = null;
              if (child.classList.contains('story-block--animating')) {
                const glyphOffset = measureGlyphOffset(child);
                liveRects = captureLiveStageWordRects(child, glyphOffset);
              }
              oldWordRectsMap.set(bIdx, liveRects || measureBlockWordRects(child));
            }
          }
        });

        clearPending();

        // Step 1: costruisce il nuovo DOM puramente inline (layout definitivo esatto)
        const frag = document.createDocumentFragment();
        const blockShiftPairs = [];
        const newBlockEls = new Map();

        newBlocks.forEach((newB, bIdx) => {
          const isChanged = changedIndices.has(bIdx);
          const el = renderBlockElement(newB, newDropcapIndices.has(bIdx), isChanged);
          if (el) {
            frag.appendChild(el);
            newBlockEls.set(bIdx, el);
            if (visibleIndices.has(bIdx) && oldBlockRects.has(bIdx)) {
              blockShiftPairs.push({ el, oldTop: oldBlockRects.get(bIdx).top });
            }
          }
        });

        contentEl.classList.remove('is-layers-settled');
        contentEl.innerHTML = '';
        contentEl.appendChild(frag);

        currentState = newState;
        currentKey = targetBits;
        storyEl.dataset.storyCurrent = targetBits;

        // Scroll anchoring: mantiene stabile il blocco in lettura
        if (anchorIdx >= 0 && contentEl.children[anchorIdx]) {
          const newAnchorTop = contentEl.children[anchorIdx].getBoundingClientRect().top;
          const scrollDelta = newAnchorTop - anchorOldTop;
          if (Math.abs(scrollDelta) > 0.5) {
            window.scrollBy(0, scrollDelta);
          }
        }

        // Step 2: costruisce lo stage di ricomposizione/scomposizione parola per parola sui blocchi cambiati
        const movingWordSpecs = [];
        const enteringWordSpecs = [];
        const leavingWordSpecs = [];
        const createdStages = [];

        changedIndices.forEach((bIdx) => {
          const el = newBlockEls.get(bIdx);
          const oldB = oldBlocks[bIdx];
          const newB = newBlocks[bIdx];
          const oldBlockRect = oldBlockRects.get(bIdx);
          const oldWordRects = oldWordRectsMap.get(bIdx);
          if (!el || !oldB || !newB || !oldBlockRect || !oldWordRects) return;

          const newBlockRect = el.getBoundingClientRect();
          const newOriginLeft = newBlockRect.left + el.clientLeft;
          const newOriginTop = newBlockRect.top + el.clientTop;
          const oldOriginLeft = oldBlockRect.left + el.clientLeft;
          const oldOriginTop = oldBlockRect.top + el.clientTop;
          const glyphOffset = measureGlyphOffset(el);
          const newWordRects = measureBlockWordRects(el);

          const oldWords = oldB.tokens.map((t) => t.value);
          const newWords = newB.tokens.map((t) => t.value);
          const ops = computeWordDiff(oldWords, newWords);
          const paired = pairDiffOps(ops, oldB.tokens, newB.tokens);

          const stage = document.createElement('span');
          stage.className = 'story-stage';
          stage.setAttribute('aria-hidden', 'true');

          // Trova la prima coordinata di ciascun hunk di inserimento per orientare la ricomposizione
          const insertHunkOrigins = new Map();
          for (let i = 0; i < paired.length; i++) {
            const p = paired[i];
            if (p.kind === 'insert' && !insertHunkOrigins.has(p.hunkIdx)) {
              const r = newWordRects[p.newIdx];
              if (r) {
                insertHunkOrigins.set(p.hunkIdx, {
                  x: r.left - newOriginLeft,
                  y: r.top - newOriginTop,
                });
              }
            }
          }

          let moveWaveIdx = 0;

          for (let i = 0; i < paired.length; i++) {
            const item = paired[i];

            if (item.kind === 'equal') {
              const newR = newWordRects[item.newIdx];
              if (!newR) continue;
              const oldR = oldWordRects[item.oldIdx];

              const newRelX = newR.left - newOriginLeft - glyphOffset.x;
              const newRelY = newR.top - newOriginTop - glyphOffset.y;

              const span = document.createElement('span');
              span.className = 'story-word';
              span.dataset.tokenIdx = String(item.newIdx);
              span.textContent = item.token.value;
              span.style.left = `${newRelX.toFixed(2)}px`;
              span.style.top = `${newRelY.toFixed(2)}px`;

              if (item.token.layer) {
                span.classList.add('story-word--tinted');
                span.style.setProperty('--story-layer-color', LAYER_COLORS[item.token.layer] || 'var(--color-ink)');
              }

              if (oldR) {
                const oldRelX = oldR.left - oldOriginLeft - glyphOffset.x;
                const oldRelY = oldR.top - oldOriginTop - glyphOffset.y;
                const dx = oldRelX - newRelX;
                const dy = oldRelY - newRelY;

                if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
                  const crossLine = Math.abs(dy) > 10;
                  const delay = Math.min(110, moveWaveIdx * 3.5);
                  const dur = crossLine ? 680 : 600;
                  moveWaveIdx++;
                  span.style.setProperty('--word-delay', `${delay.toFixed(1)}ms`);
                  span.style.setProperty('--word-dur', `${dur}ms`);
                  span.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
                  movingWordSpecs.push(span);
                }
              }

              stage.appendChild(span);
              continue;
            }

            if (item.kind === 'insert') {
              const newR = newWordRects[item.newIdx];
              if (!newR) continue;

              const newRelX = newR.left - newOriginLeft - glyphOffset.x;
              const newRelY = newR.top - newOriginTop - glyphOffset.y;
              const origin = insertHunkOrigins.get(item.hunkIdx);
              const wrappedLine = origin && newR.top - newOriginTop > origin.y + 10;
              const inDx = wrappedLine ? -10 : -14;
              const inDy = wrappedLine ? -5 : 4;
              const delay = 55 + Math.min(165, item.idxInHunk * 14);

              const span = document.createElement('span');
              span.className = 'story-word story-word--in';
              span.dataset.tokenIdx = String(item.newIdx);
              span.textContent = item.token.value;
              span.style.left = `${newRelX.toFixed(2)}px`;
              span.style.top = `${newRelY.toFixed(2)}px`;
              span.style.setProperty('--word-delay', `${delay}ms`);
              span.style.transform = `translate3d(${inDx}px, ${inDy}px, 0) scale(0.93)`;

              if (item.token.layer) {
                span.classList.add('story-word--tinted');
                span.style.setProperty('--story-layer-color', LAYER_COLORS[item.token.layer] || 'var(--color-ink)');
              }

              stage.appendChild(span);
              enteringWordSpecs.push(span);
              continue;
            }

            if (item.kind === 'delete') {
              const oldR = oldWordRects[item.oldIdx];
              if (!oldR) continue;

              const oldRelX = oldR.left - oldOriginLeft - glyphOffset.x;
              const oldRelY = oldR.top - oldOriginTop - glyphOffset.y;
              const delay = Math.min(70, item.idxInHunk * 8);

              const span = document.createElement('span');
              span.className = 'story-word story-word--out';
              span.textContent = item.token.value;
              span.style.left = `${oldRelX.toFixed(2)}px`;
              span.style.top = `${oldRelY.toFixed(2)}px`;
              span.style.setProperty('--word-delay', `${delay}ms`);
              span.style.transform = 'translate3d(0, 0, 0) scale(1)';

              if (item.token.layer) {
                span.classList.add('story-word--tinted');
                span.style.setProperty('--story-layer-color', LAYER_COLORS[item.token.layer] || 'var(--color-ink)');
              }

              stage.appendChild(span);
              leavingWordSpecs.push(span);
            }
          }

          el.classList.add('story-block--animating');
          el.appendChild(stage);
          createdStages.push({ blockEl: el, stageEl: stage });
        });

        activeStages = createdStages;

        // Step 3 (FLIP Invert) a livello di blocco
        const blockMeasurements = blockShiftPairs.map((pair) => ({
          el: pair.el,
          oldTop: pair.oldTop,
          newTop: pair.el.getBoundingClientRect().top,
        }));

        const movedBlocks = [];
        for (let i = 0; i < blockMeasurements.length; i++) {
          const { el, oldTop, newTop } = blockMeasurements[i];
          const dy = oldTop - newTop;
          if (Math.abs(dy) > 0.5 && Math.abs(dy) < 720) {
            el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
            movedBlocks.push(el);
          }
        }

        // Step 4 (FLIP Play): doppio requestAnimationFrame
        const raf1 = window.requestAnimationFrame(() => {
          const raf2 = window.requestAnimationFrame(() => {
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.add('story-block--moving');
              movedBlocks[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < movingWordSpecs.length; i++) {
              movingWordSpecs[i].classList.add('story-word--move');
              movingWordSpecs[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < enteringWordSpecs.length; i++) {
              enteringWordSpecs[i].classList.add('is-active');
              enteringWordSpecs[i].style.transform = 'translate3d(0, 0, 0) scale(1)';
            }
            for (let i = 0; i < leavingWordSpecs.length; i++) {
              leavingWordSpecs[i].classList.add('is-active');
              leavingWordSpecs[i].style.transform = 'translate3d(8px, -4px, 0) scale(0.91)';
            }
          });
          pendingRafs.push(raf2);
        });
        pendingRafs.push(raf1);

        // Passaggio invisibile dallo stage al testo inline nativo a curva completata
        cleanupTimers.push(
          window.setTimeout(() => {
            finishStages();
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.remove('story-block--moving');
              movedBlocks[i].style.transform = '';
            }
          }, 860)
        );

        // Una volta rese evidenti le modifiche colorate, le riporta dolcemente al colore #1A1D20
        if (newState.hasActiveLayers) {
          cleanupTimers.push(
            window.setTimeout(() => {
              if (storyEl.dataset.storyCurrent === targetBits) {
                contentEl.classList.add('is-layers-settled');
              }
            }, 1800)
          );
        }
      }

      document.addEventListener('marea:layers-change', (event) => {
        if (!storyEl.isConnected) return;
        const detail = event.detail || {};
        const activeLayers = Array.isArray(detail.activeLayers) ? detail.activeLayers : [];
        const targetBits = layersToBinary(activeLayers);
        transitionToBits(targetBits);
      });
    });

    initMareaStoryIndex(root);
  }

  function initMareaStoryIndex(root = document) {
    const indexNodes = root.querySelectorAll('[data-story-index]');
    if (!indexNodes.length) return;

    indexNodes.forEach((indexEl) => {
      if (indexEl.dataset.mareaReady === '1') return;
      indexEl.dataset.mareaReady = '1';

      const toggleBtn = indexEl.querySelector('[data-story-index-toggle]');
      const wheelTrack = indexEl.querySelector('[data-story-wheel-track]');
      const wheelItems = Array.from(indexEl.querySelectorAll('[data-story-wheel-item]'));
      const topLink = indexEl.querySelector('[data-story-index-top]');
      const links = Array.from(indexEl.querySelectorAll('[data-story-target]'));
      if (!links.length) return;

      const mobileQuery = window.matchMedia('(max-width: 720px)');
      let currentActiveAnchor = 'top';
      let isProgrammaticWheelScroll = false;
      let wheelSettleTimer = null;
      let wheelRaf = null;
      let wheelProgrammaticTimer = null;
      let lastWheelNavigatedAnchor = '';

      const updateWheelVisuals = () => {
        wheelRaf = null;
        if (!wheelTrack || !wheelItems.length) return 0;

        const itemHeight = wheelItems[0].offsetHeight || 40;
        const centerY = wheelTrack.scrollTop + wheelTrack.clientHeight / 2;
        let closestIdx = 0;
        let closestDist = Infinity;

        for (let i = 0; i < wheelItems.length; i++) {
          const item = wheelItems[i];
          const itemCenter = item.offsetTop + item.offsetHeight / 2;
          const normDist = (itemCenter - centerY) / itemHeight;
          const absDist = Math.abs(normDist);

          if (absDist < closestDist) {
            closestDist = absDist;
            closestIdx = i;
          }

          const clamped = Math.max(-5.5, Math.min(5.5, normDist));
          const absClamped = Math.abs(clamped);
          const rotateX = -clamped * 6.5;
          const scale = Math.max(0.86, 1 - absClamped * 0.025);
          const opacity = Math.max(0.42, 1 - absClamped * 0.1);

          item.style.transform = `rotateX(${rotateX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          item.style.opacity = opacity.toFixed(3);
        }

        for (let i = 0; i < wheelItems.length; i++) {
          const isCenter = i === closestIdx;
          wheelItems[i].classList.toggle('is-centered', isCenter);
          wheelItems[i].setAttribute('aria-selected', isCenter ? 'true' : 'false');
        }

        return closestIdx;
      };

      const centerWheelOnAnchor = (anchor, smooth = false) => {
        if (!wheelTrack || !wheelItems.length) return;
        let targetIdx = wheelItems.findIndex((el) => (el.dataset.storyTarget || '') === anchor);
        if (targetIdx < 0) targetIdx = 0;

        const targetItem = wheelItems[targetIdx];
        const targetScrollTop = Math.max(
          0,
          targetItem.offsetTop + targetItem.offsetHeight / 2 - wheelTrack.clientHeight / 2
        );

        isProgrammaticWheelScroll = true;
        if (wheelProgrammaticTimer) window.clearTimeout(wheelProgrammaticTimer);
        wheelTrack.scrollTo({
          top: targetScrollTop,
          behavior: smooth && !reduceMotionQuery.matches ? 'smooth' : 'auto',
        });
        updateWheelVisuals();
        wheelProgrammaticTimer = window.setTimeout(() => {
          isProgrammaticWheelScroll = false;
        }, smooth ? 380 : 60);
      };

      const setOpenState = (open) => {
        indexEl.classList.toggle('is-open', open);
        document.body.classList.toggle('is-story-index-open', open && mobileQuery.matches);
        if (toggleBtn) {
          toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
          toggleBtn.setAttribute('aria-label', open ? 'Chiudi indice della storia' : 'Apri indice della storia');
        }
        if (open && mobileQuery.matches) {
          document.querySelectorAll('.block-layers.is-open').forEach((layersEl) => {
            layersEl.classList.remove('is-open');
            const layersToggle = layersEl.querySelector('[data-layers-toggle]');
            if (layersToggle) layersToggle.setAttribute('aria-expanded', 'false');
          });
          lastWheelNavigatedAnchor = currentActiveAnchor;
          window.requestAnimationFrame(() => {
            centerWheelOnAnchor(currentActiveAnchor, false);
          });
        }
      };

      if (toggleBtn) {
        toggleBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          setOpenState(!indexEl.classList.contains('is-open'));
        });
      }

      let tapStart = null;
      const onDocPointerDown = (event) => {
        if (!indexEl.isConnected) {
          document.removeEventListener('pointerdown', onDocPointerDown);
          document.removeEventListener('pointerup', onDocPointerUp);
          return;
        }
        if (!mobileQuery.matches || !indexEl.classList.contains('is-open')) {
          tapStart = null;
          return;
        }
        const target = event.target;
        if (
          target instanceof Node &&
          (indexEl.contains(target) || (target instanceof Element && target.closest('.block-layers')))
        ) {
          tapStart = null;
          return;
        }
        tapStart = { x: event.clientX, y: event.clientY };
      };

      const onDocPointerUp = (event) => {
        if (!tapStart) return;
        const start = tapStart;
        tapStart = null;
        if (!indexEl.isConnected || !mobileQuery.matches || !indexEl.classList.contains('is-open')) {
          return;
        }
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) {
          setOpenState(false);
        }
      };

      document.addEventListener('pointerdown', onDocPointerDown, { passive: true });
      document.addEventListener('pointerup', onDocPointerUp, { passive: true });

      const getStoryContent = () => {
        const scope = indexEl.closest('.marea-page-slot') || document;
        return scope.querySelector('[data-marea-story] [data-story-content]');
      };

      const findTargetHeading = (anchor) => {
        const contentEl = getStoryContent();
        if (!contentEl || !anchor) return null;

        const direct =
          contentEl.querySelector(`[data-story-anchor="${anchor}"]`) ||
          contentEl.querySelector(`#${CSS.escape(anchor)}`);
        if (direct) return direct;

        const actMatch = anchor.match(/^story-atto-(\d+)$/);
        if (actMatch) {
          const idx = Number(actMatch[1]) - 1;
          return contentEl.querySelectorAll('h2')[idx] || null;
        }

        const chapMatch = anchor.match(/^story-capitolo-(\d+)$/);
        if (chapMatch) {
          const idx = Number(chapMatch[1]) - 1;
          return contentEl.querySelectorAll('h4')[idx] || null;
        }

        return null;
      };

      const setActiveAnchor = (activeChapterAnchor, activeActAnchor) => {
        links.forEach((link) => {
          const target = link.dataset.storyTarget || '';
          const isMatch =
            (activeChapterAnchor && target === activeChapterAnchor) ||
            (activeActAnchor && target === activeActAnchor);
          link.classList.toggle('is-active', Boolean(isMatch));
          if (isMatch) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };

      let storyScrollRaf = null;
      let removeScrollInterruptListeners = null;

      const cancelStoryScroll = () => {
        if (storyScrollRaf !== null) {
          window.cancelAnimationFrame(storyScrollRaf);
          storyScrollRaf = null;
        }
        if (removeScrollInterruptListeners) {
          removeScrollInterruptListeners();
          removeScrollInterruptListeners = null;
        }
      };

      const animateStoryScrollTo = (rawTargetTop, onDone) => {
        cancelStoryScroll();

        const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const targetTop = Math.max(0, Math.min(rawTargetTop, maxScrollY));
        const startY = window.scrollY;
        const delta = targetTop - startY;

        if (reduceMotionQuery.matches || Math.abs(delta) < 1) {
          window.scrollTo(0, targetTop);
          if (onDone) onDone();
          return;
        }

        // Durata progressiva lenta e fluida, sia su desktop sia su mobile
        const duration = Math.round(Math.min(2000, Math.max(950, 880 + Math.sqrt(Math.abs(delta)) * 14)));
        const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

        const onUserInterrupt = (event) => {
          if (event.type === 'keydown') {
            const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
            if (!scrollKeys.has(event.key)) return;
          } else if (event.target instanceof Node && indexEl.contains(event.target)) {
            return;
          }
          cancelStoryScroll();
        };

        window.addEventListener('wheel', onUserInterrupt, { passive: true });
        window.addEventListener('touchstart', onUserInterrupt, { passive: true });
        window.addEventListener('keydown', onUserInterrupt, { passive: true });
        removeScrollInterruptListeners = () => {
          window.removeEventListener('wheel', onUserInterrupt);
          window.removeEventListener('touchstart', onUserInterrupt);
          window.removeEventListener('keydown', onUserInterrupt);
        };

        let startTime = null;
        const step = (now) => {
          if (!indexEl.isConnected) {
            cancelStoryScroll();
            return;
          }
          if (startTime === null) startTime = now;
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / duration);
          const eased = easeInOutQuart(progress);

          window.scrollTo(0, startY + delta * eased);

          if (progress < 1) {
            storyScrollRaf = window.requestAnimationFrame(step);
          } else {
            storyScrollRaf = null;
            if (removeScrollInterruptListeners) {
              removeScrollInterruptListeners();
              removeScrollInterruptListeners = null;
            }
            window.scrollTo(0, targetTop);
            if (onDone) onDone();
          }
        };

        storyScrollRaf = window.requestAnimationFrame(step);
      };

      const scrollStoryToAnchor = (anchor) => {
        if (!anchor || anchor === 'top') {
          currentActiveAnchor = 'top';
          animateStoryScrollTo(0, () => {
            document.dispatchEvent(new CustomEvent('marea:chapter-change', { detail: { anchor: 'top' } }));
          });
          document.dispatchEvent(new CustomEvent('marea:chapter-change', { detail: { anchor: 'top' } }));
          return;
        }

        const targetEl = findTargetHeading(anchor);
        if (!targetEl) return;

        const topOffset = mobileQuery.matches ? 24 : 80;
        const targetTop = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - topOffset);
        currentActiveAnchor = anchor;
        animateStoryScrollTo(targetTop, () => {
          document.dispatchEvent(new CustomEvent('marea:chapter-change', { detail: { anchor } }));
        });
        document.dispatchEvent(new CustomEvent('marea:chapter-change', { detail: { anchor } }));
      };

      if (wheelTrack && wheelItems.length) {
        const settleWheelSelection = () => {
          if (isProgrammaticWheelScroll || !indexEl.classList.contains('is-open')) return;
          const centeredIdx = updateWheelVisuals();
          const chosenItem = wheelItems[centeredIdx];
          if (!chosenItem) return;
          const targetAnchor = chosenItem.dataset.storyTarget || 'top';
          if (targetAnchor !== lastWheelNavigatedAnchor) {
            lastWheelNavigatedAnchor = targetAnchor;
            scrollStoryToAnchor(targetAnchor);
          }
        };

        wheelTrack.addEventListener(
          'scroll',
          () => {
            if (!wheelRaf) {
              wheelRaf = window.requestAnimationFrame(updateWheelVisuals);
            }
            if (wheelSettleTimer) window.clearTimeout(wheelSettleTimer);
            if (!isProgrammaticWheelScroll) {
              wheelSettleTimer = window.setTimeout(settleWheelSelection, 130);
            }
          },
          { passive: true }
        );

        wheelItems.forEach((item) => {
          item.addEventListener('click', () => {
            const targetAnchor = item.dataset.storyTarget || 'top';
            lastWheelNavigatedAnchor = targetAnchor;
            centerWheelOnAnchor(targetAnchor, true);
            scrollStoryToAnchor(targetAnchor);
          });
        });
      }

      if (topLink) {
        topLink.addEventListener('click', (event) => {
          event.preventDefault();
          scrollStoryToAnchor('top');
        });
      }

      links.forEach((link) => {
        if (link.hasAttribute('data-story-wheel-item')) return;
        link.addEventListener('click', (event) => {
          const anchor = link.dataset.storyTarget || '';
          const targetEl = findTargetHeading(anchor);
          if (!targetEl) return;

          event.preventDefault();
          scrollStoryToAnchor(anchor);

          const parentActItem = link.closest('.block-story-index__act');
          const parentActLink = parentActItem
            ? parentActItem.querySelector('.block-story-index__act-link')
            : null;
          const isChapter = link.classList.contains('block-story-index__chapter-link');
          setActiveAnchor(
            isChapter ? anchor : '',
            isChapter ? (parentActLink ? parentActLink.dataset.storyTarget || '' : '') : anchor
          );
        });
      });

      let scrollRaf = null;
      const syncActiveFromScroll = () => {
        scrollRaf = null;
        if (!indexEl.isConnected) {
          cancelStoryScroll();
          document.body.classList.remove('is-story-index-open');
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
          document.removeEventListener('marea:layers-change', onLayersChange);
          document.removeEventListener('pointerdown', onDocPointerDown);
          document.removeEventListener('pointerup', onDocPointerUp);
          return;
        }

        const contentEl = getStoryContent();
        if (!contentEl) return;

        const headings = Array.from(contentEl.querySelectorAll('h2[data-story-anchor], h4[data-story-anchor]'));
        if (!headings.length) return;

        const triggerLine = 130;
        let activeAct = '';
        let activeChapter = '';

        for (let i = 0; i < headings.length; i++) {
          const h = headings[i];
          const top = h.getBoundingClientRect().top;
          if (top <= triggerLine) {
            const anchor = h.getAttribute('data-story-anchor') || '';
            if (h.tagName.toLowerCase() === 'h2') {
              activeAct = anchor;
              activeChapter = '';
            } else if (h.tagName.toLowerCase() === 'h4') {
              activeChapter = anchor;
            }
          } else {
            break;
          }
        }

        if (!activeAct && !activeChapter) {
          const firstAct = links.find((l) => l.classList.contains('block-story-index__act-link'));
          if (firstAct) activeAct = firstAct.dataset.storyTarget || '';
        }

        currentActiveAnchor = activeChapter || activeAct || 'top';
        setActiveAnchor(activeChapter, activeAct);
      };

      const onScroll = () => {
        if (scrollRaf) return;
        scrollRaf = window.requestAnimationFrame(syncActiveFromScroll);
      };

      const onLayersChange = () => {
        window.setTimeout(syncActiveFromScroll, 120);
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      document.addEventListener('marea:layers-change', onLayersChange);
      syncActiveFromScroll();
    });
  }

  window.MareaInitStory = initMareaStory;
  window.MareaInitStoryIndex = initMareaStoryIndex;
  initMareaStory(document);
  initMareaStoryIndex(document);
})();
