/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   - Convivenza multi-layer: unisce automaticamente i layer attivi su 00000
     quando non esiste un file combinato, oppure attribuisce i colori al file combinato
   - Colori simultanei per tutti i layer attivi
   - Rendering puramente inline (zero inline-block -> zero problemi di kerning e a-capo)
   - Transizione editoriale continua: FLIP di blocco + dissolvenza incrociata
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

  // Separa la prima lettera (capolettera) dal resto del testo del primo paragrafo
  function splitDropcapFromText(text) {
    const match = (text || '').match(/^\s*(\p{L})([\s\S]*)$/u);
    if (!match) {
      return { cap: '', rest: text || '' };
    }
    return { cap: match[1], rest: match[2] || '' };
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

  // Appende una lista di token inline raggruppati per (className, layer) -> kerning e a-capo 100% nativi
  function appendGroupedTokens(container, items, hasCap, startsWithSpace, collectTailNodes) {
    const groups = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const needsLeadingSpace = i > 0 || (hasCap && startsWithSpace);
      const prev = groups.length > 0 ? groups[groups.length - 1] : null;
      if (prev && prev.kind === item.kind && prev.layer === item.layer) {
        prev.words.push(item.value);
      } else {
        groups.push({
          kind: item.kind,
          layer: item.layer,
          words: [item.value],
          leadingSpace: needsLeadingSpace,
        });
      }
    }

    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      const text = (group.leadingSpace ? ' ' : '') + group.words.join(' ');

      if (group.kind === 'prefix' && !group.layer) {
        container.appendChild(document.createTextNode(text));
        continue;
      }

      const span = document.createElement('span');
      span.textContent = text;

      const classes = [];
      if (group.layer) {
        classes.push('story-layer-span');
        span.style.setProperty('--story-layer-color', LAYER_COLORS[group.layer] || 'var(--color-ink)');
      }
      if (group.kind === 'equal') {
        classes.push('story-tail', 'story-tail--equal');
      } else if (group.kind === 'insert') {
        classes.push('story-tail', 'story-tail--in');
      }

      if (classes.length > 0) {
        span.className = classes.join(' ');
      }
      if (collectTailNodes && (group.kind === 'equal' || group.kind === 'insert')) {
        collectTailNodes.push(span);
      }
      container.appendChild(span);
    }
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
          const blocks = baseBlocks.map((b, bIdx) => {
            const isFirstP = useDropcap && b.tag === 'p' && baseBlocks.findIndex((x) => x.tag === 'p') === bIdx;
            const split = isFirstP ? splitDropcapFromText(b.text) : { cap: '', rest: b.text };
            const words = extractWords(split.rest);
            return {
              tag: b.tag,
              outerHTML: b.outerHTML,
              isStatic: true,
              cap: split.cap,
              capLayer: null,
              startsWithSpace: /^\s/.test(split.rest),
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
        const firstBasePIdx = useDropcap ? baseBlocks.findIndex((x) => x.tag === 'p') : -1;
        const firstRefPIdx = useDropcap ? refBlocks.findIndex((x) => x.tag === 'p') : -1;

        const resolvedBlocks = refBlocks.map((refB, bIdx) => {
          const baseB = baseBlocks[bIdx] && baseBlocks[bIdx].tag === refB.tag ? baseBlocks[bIdx] : null;
          const isTextDiff = TEXT_DIFF_TAGS.has(refB.tag);

          if (!isTextDiff || !baseB) {
            return {
              tag: refB.tag,
              outerHTML: refB.outerHTML,
              isStatic: true,
              cap: '',
              capLayer: null,
              startsWithSpace: false,
              tokens: [],
              plainText: refB.text,
            };
          }

          const isFirstBaseP = bIdx === firstBasePIdx;
          const isFirstRefP = bIdx === firstRefPIdx;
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
      function renderBlockElement(blockState, isFirstParagraph) {
        if (blockState.isStatic) {
          return createStaticBlockElement(blockState, isFirstParagraph && useDropcap);
        }

        const el = document.createElement(blockState.tag);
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

        const items = blockState.tokens.map((t) => ({
          kind: 'prefix',
          value: t.value,
          layer: t.layer,
        }));
        appendGroupedTokens(el, items, Boolean(blockState.cap), blockState.startsWithSpace, null);
        return el;
      }

      let currentKey = storyEl.dataset.storyCurrent || baseKey || '00000';
      let currentState = buildState(currentKey);
      let cleanupTimers = [];
      let pendingRafs = [];
      let activeGhosts = [];

      function removeGhosts() {
        for (let i = 0; i < activeGhosts.length; i++) {
          const g = activeGhosts[i];
          if (g && g.parentNode) {
            g.parentNode.removeChild(g);
          }
        }
        activeGhosts = [];
      }

      function clearPending() {
        cleanupTimers.forEach((id) => window.clearTimeout(id));
        cleanupTimers = [];
        pendingRafs.forEach((id) => window.cancelAnimationFrame(id));
        pendingRafs = [];
        removeGhosts();
      }

      function renderInstantState(targetState) {
        contentEl.classList.remove('is-layers-settled');
        const frag = document.createDocumentFragment();
        const firstPIdx = targetState.blocks.findIndex((b) => b.tag === 'p');
        targetState.blocks.forEach((b, bIdx) => {
          const el = renderBlockElement(b, bIdx === firstPIdx);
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

        clearPending();

        const oldState = currentState;
        const newState = buildState(targetBits);

        if (reduceMotionQuery.matches) {
          renderInstantState(newState);
          return;
        }

        const oldBlocks = oldState.blocks;
        const newBlocks = newState.blocks;
        const firstNewPIdx = newBlocks.findIndex((b) => b.tag === 'p');

        // Step 0: misura le posizioni correnti dei blocchi visibili e l'ancora di scroll
        const vh = window.innerHeight || 800;
        const currentChildren = Array.from(contentEl.children);
        const visibleIndices = new Set();
        const oldBlockTops = new Map();
        let anchorIdx = -1;
        let anchorOldTop = 0;

        for (let bIdx = 0; bIdx < currentChildren.length; bIdx++) {
          const rect = currentChildren[bIdx].getBoundingClientRect();
          if (anchorIdx === -1 && rect.bottom > 0 && rect.top < vh) {
            anchorIdx = bIdx;
            anchorOldTop = rect.top;
          }
          if (rect.bottom >= -VIEWPORT_BUFFER && rect.top <= vh + VIEWPORT_BUFFER) {
            visibleIndices.add(bIdx);
            oldBlockTops.set(bIdx, rect.top);
          }
        }

        // Step 1: costruisce il nuovo DOM (tutto inline, con colori simultanei su tutti i blocchi)
        const frag = document.createDocumentFragment();
        const blockShiftPairs = [];
        const tailNodes = [];
        const ghostNodes = [];

        newBlocks.forEach((newB, bIdx) => {
          const isVisible = visibleIndices.has(bIdx);
          const oldB = oldBlocks[bIdx] && oldBlocks[bIdx].tag === newB.tag ? oldBlocks[bIdx] : null;
          const isChanged =
            isVisible &&
            TEXT_DIFF_TAGS.has(newB.tag) &&
            oldB !== null &&
            tokensSignature(oldB) !== tokensSignature(newB);

          if (!isChanged) {
            const el = renderBlockElement(newB, bIdx === firstNewPIdx);
            if (el) {
              frag.appendChild(el);
              if (isVisible && oldBlockTops.has(bIdx)) {
                blockShiftPairs.push({ el, oldTop: oldBlockTops.get(bIdx) });
              }
            }
            return;
          }

          const oldWords = oldB.tokens.map((t) => t.value);
          const newWords = newB.tokens.map((t) => t.value);
          const ops = computeWordDiff(oldWords, newWords);

          // Trova il primo indice in cui cambia la parola oppure il suo colore di layer
          let firstChangeIdx = -1;
          let oi = 0;
          let ni = 0;
          for (let k = 0; k < ops.length; k++) {
            if (ops[k].type !== 'equal') {
              firstChangeIdx = k;
              break;
            }
            if ((oldB.tokens[oi] && oldB.tokens[oi].layer) !== (newB.tokens[ni] && newB.tokens[ni].layer)) {
              firstChangeIdx = k;
              break;
            }
            oi++;
            ni++;
          }

          if (firstChangeIdx === -1) {
            const el = renderBlockElement(newB, bIdx === firstNewPIdx);
            if (el) {
              frag.appendChild(el);
              if (oldBlockTops.has(bIdx)) {
                blockShiftPairs.push({ el, oldTop: oldBlockTops.get(bIdx) });
              }
            }
            return;
          }

          const el = document.createElement(newB.tag);
          el.className = 'story-block--animating';

          if (newB.cap) {
            const capEl = document.createElement('span');
            capEl.className = 'block-story__dropcap';
            if (newB.capLayer) {
              capEl.classList.add('block-story__dropcap--tinted');
              capEl.style.setProperty('--story-layer-color', LAYER_COLORS[newB.capLayer] || 'var(--color-ink)');
            }
            capEl.textContent = newB.cap;
            el.appendChild(capEl);
          }

          const renderedItems = [];
          let newTokenIdx = 0;
          for (let k = 0; k < ops.length; k++) {
            const op = ops[k];
            if (op.type === 'delete') continue;
            const tok = newB.tokens[newTokenIdx++];
            const kind = k < firstChangeIdx ? 'prefix' : op.type === 'insert' ? 'insert' : 'equal';
            renderedItems.push({
              kind,
              value: tok.value,
              layer: tok.layer,
            });
          }

          appendGroupedTokens(el, renderedItems, Boolean(newB.cap), newB.startsWithSpace, tailNodes);

          // Ghost della vecchia coda (mantiene i colori dei layer precedenti durante la dissolvenza)
          const oldTailTokens = oldB.tokens.slice(firstChangeIdx);
          if (oldTailTokens.length > 0) {
            const ghost = document.createElement('span');
            ghost.className = 'story-block-ghost';
            ghost.setAttribute('aria-hidden', 'true');

            if (oldB.cap) {
              const ghostCap = document.createElement('span');
              ghostCap.className = 'block-story__dropcap story-ghost-hidden';
              ghostCap.textContent = oldB.cap;
              ghost.appendChild(ghostCap);
            }

            if (firstChangeIdx > 0) {
              const hiddenPrefix = document.createElement('span');
              hiddenPrefix.className = 'story-ghost-hidden';
              const prefixText =
                (oldB.cap && oldB.startsWithSpace ? ' ' : '') +
                oldB.tokens.slice(0, firstChangeIdx).map((t) => t.value).join(' ');
              hiddenPrefix.textContent = prefixText;
              ghost.appendChild(hiddenPrefix);
            }

            const tailStartHasSpace = firstChangeIdx > 0 || (Boolean(oldB.cap) && oldB.startsWithSpace);
            const ghostTailItems = oldTailTokens.map((t) => ({
              kind: 'prefix',
              value: t.value,
              layer: t.layer,
            }));
            appendGroupedTokens(ghost, ghostTailItems, true, tailStartHasSpace, null);

            el.appendChild(ghost);
            ghostNodes.push(ghost);
          }

          frag.appendChild(el);
          if (oldBlockTops.has(bIdx)) {
            blockShiftPairs.push({ el, oldTop: oldBlockTops.get(bIdx) });
          }
        });

        contentEl.classList.remove('is-layers-settled');
        contentEl.innerHTML = '';
        contentEl.appendChild(frag);
        activeGhosts = ghostNodes;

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

        // Step 2 (FLIP Invert) a livello di blocco
        const blockMeasurements = blockShiftPairs.map((pair) => ({
          el: pair.el,
          oldTop: pair.oldTop,
          newTop: pair.el.getBoundingClientRect().top,
        }));

        const movedBlocks = [];
        for (let i = 0; i < blockMeasurements.length; i++) {
          const { el, oldTop, newTop } = blockMeasurements[i];
          const dy = oldTop - newTop;
          if (Math.abs(dy) > 0.5 && Math.abs(dy) < 520) {
            el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
            movedBlocks.push(el);
          }
        }

        // Step 3 (FLIP Play): doppio requestAnimationFrame
        const raf1 = window.requestAnimationFrame(() => {
          const raf2 = window.requestAnimationFrame(() => {
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.add('story-block--moving');
              movedBlocks[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < ghostNodes.length; i++) {
              ghostNodes[i].classList.add('is-leaving');
            }
            for (let i = 0; i < tailNodes.length; i++) {
              tailNodes[i].classList.add('is-entering');
            }
          });
          pendingRafs.push(raf2);
        });
        pendingRafs.push(raf1);

        // Rimuove i ghost a dissolvenza completata
        if (ghostNodes.length > 0) {
          cleanupTimers.push(
            window.setTimeout(() => {
              removeGhosts();
            }, 440)
          );
        }

        // Rilascia i layer GPU dopo la fine della curva bezier (zero cambio di layout)
        cleanupTimers.push(
          window.setTimeout(() => {
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.remove('story-block--moving');
              movedBlocks[i].style.transform = '';
            }
          }, 720)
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
  }

  window.MareaInitStory = initMareaStory;
  initMareaStory(document);
})();
