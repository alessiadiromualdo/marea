/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   Transizione editoriale continua: FLIP a livello di blocco + dissolvenza
   incrociata puramente inline (zero inline-block, zero scatti, zero reflow)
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

  // Trova la versione esatta oppure il miglior sottoinsieme disponibile
  function resolveVersionKey(targetBits, versions) {
    if (Object.prototype.hasOwnProperty.call(versions, targetBits)) {
      return targetBits;
    }

    const keys = Object.keys(versions);
    if (keys.length === 0) return '';

    let bestKey = '';
    let bestScore = -1;

    for (const key of keys) {
      let validSubset = true;
      let matchedOnes = 0;

      for (let i = 0; i < 5; i++) {
        const kBit = key[i] || '0';
        const tBit = targetBits[i] || '0';
        if (kBit === '1' && tBit === '0') {
          validSubset = false;
          break;
        }
        if (kBit === '1' && tBit === '1') {
          matchedOnes++;
        }
      }

      if (validSubset && matchedOnes > bestScore) {
        bestScore = matchedOnes;
        bestKey = key;
      }
    }

    if (bestKey) return bestKey;
    if (Object.prototype.hasOwnProperty.call(versions, '00000')) return '00000';
    return keys[0];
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

      const blockCache = new Map();
      function getBlocks(key) {
        if (!blockCache.has(key)) {
          blockCache.set(key, extractBlocks(versions[key] || ''));
        }
        return blockCache.get(key);
      }

      const useDropcap = storyEl.dataset.storyDropcap !== 'false';
      let currentKey = storyEl.dataset.storyCurrent || '00000';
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

      function renderInstant(targetKey) {
        const html = versions[targetKey] || '';
        contentEl.innerHTML = html;
        if (useDropcap) {
          applyDropcapToStaticHtml(contentEl);
        }
        currentKey = targetKey;
        storyEl.dataset.storyCurrent = targetKey;
      }

      function transitionToVersion(targetKey, highlightColor) {
        if (!targetKey || targetKey === currentKey || !versions[targetKey]) {
          return;
        }

        clearPending();

        if (reduceMotionQuery.matches) {
          renderInstant(targetKey);
          return;
        }

        const oldBlocks = getBlocks(currentKey);
        const newBlocks = getBlocks(targetKey);
        const firstOldPIdx = useDropcap ? oldBlocks.findIndex((b) => b.tag === 'p') : -1;
        const firstNewPIdx = useDropcap ? newBlocks.findIndex((b) => b.tag === 'p') : -1;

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

        // Step 1: costruisce il nuovo DOM
        // - Tutti i testi sono puramente inline (zero inline-block -> zero salti di impaginazione)
        // - I blocchi visibili modificati hanno una coda inline in dissolvenza + un ghost del testo precedente
        const frag = document.createDocumentFragment();
        const blockShiftPairs = [];
        const tailNodes = [];
        const tintedNodes = [];
        const ghostNodes = [];
        const animatedBlockIndices = [];

        newBlocks.forEach((newB, bIdx) => {
          const isVisible = visibleIndices.has(bIdx);
          const oldB = oldBlocks[bIdx] && oldBlocks[bIdx].tag === newB.tag ? oldBlocks[bIdx] : null;
          const isChangedText =
            isVisible &&
            TEXT_DIFF_TAGS.has(newB.tag) &&
            oldB !== null &&
            oldB.text !== newB.text;

          if (!isChangedText) {
            const staticEl = createStaticBlockElement(newB, bIdx === firstNewPIdx);
            if (staticEl) {
              frag.appendChild(staticEl);
              if (isVisible && oldBlockTops.has(bIdx)) {
                blockShiftPairs.push({ el: staticEl, oldTop: oldBlockTops.get(bIdx) });
              }
            }
            return;
          }

          let oldText = oldB.text;
          let newText = newB.text;
          let oldCap = '';
          let newCap = '';

          if (bIdx === firstOldPIdx) {
            const oldSplit = splitDropcapFromText(oldB.text);
            oldCap = oldSplit.cap;
            oldText = oldSplit.rest;
          }
          if (bIdx === firstNewPIdx) {
            const newSplit = splitDropcapFromText(newB.text);
            newCap = newSplit.cap;
            newText = newSplit.rest;
          }

          const oldWords = extractWords(oldText);
          const newWords = extractWords(newText);
          const ops = computeWordDiff(oldWords, newWords);
          const firstChangeIdx = ops.findIndex((op) => op.type !== 'equal');

          if (firstChangeIdx === -1) {
            const staticEl = createStaticBlockElement(newB, bIdx === firstNewPIdx);
            if (staticEl) {
              frag.appendChild(staticEl);
              if (oldBlockTops.has(bIdx)) {
                blockShiftPairs.push({ el: staticEl, oldTop: oldBlockTops.get(bIdx) });
              }
            }
            return;
          }

          const el = document.createElement(newB.tag);
          el.className = 'story-block--animating';
          animatedBlockIndices.push(bIdx);

          const newStartsWithSpace = /^\s/.test(newText);
          const oldStartsWithSpace = /^\s/.test(oldText);

          if (newCap) {
            const capEl = document.createElement('span');
            capEl.className = 'block-story__dropcap';
            capEl.textContent = newCap;
            if (oldCap && oldCap !== newCap) {
              capEl.classList.add('block-story__dropcap--tinted');
              capEl.style.setProperty('--story-layer-color', highlightColor);
              tintedNodes.push(capEl);
            }
            el.appendChild(capEl);
          }

          // Raggruppa parole contigue dello stesso tipo (prefix / equal / insert) in pochissimi nodi inline
          const groups = [];
          let renderedIdx = 0;

          for (let k = 0; k < ops.length; k++) {
            const op = ops[k];
            if (op.type === 'delete') continue;

            const kind = k < firstChangeIdx ? 'prefix' : op.type === 'insert' ? 'insert' : 'equal';
            const needsLeadingSpace = renderedIdx > 0 || (Boolean(newCap) && newStartsWithSpace);

            if (groups.length > 0 && groups[groups.length - 1].kind === kind) {
              groups[groups.length - 1].words.push(op.value);
            } else {
              groups.push({ kind, words: [op.value], leadingSpace: needsLeadingSpace });
            }
            renderedIdx++;
          }

          for (let g = 0; g < groups.length; g++) {
            const group = groups[g];
            const chunk = (group.leadingSpace ? ' ' : '') + group.words.join(' ');

            if (group.kind === 'prefix') {
              el.appendChild(document.createTextNode(chunk));
            } else {
              const span = document.createElement('span');
              span.textContent = chunk;
              if (group.kind === 'insert') {
                span.className = 'story-tail story-tail--in';
                span.style.setProperty('--story-layer-color', highlightColor);
                tintedNodes.push(span);
              } else {
                span.className = 'story-tail story-tail--equal';
              }
              tailNodes.push(span);
              el.appendChild(span);
            }
          }

          // Ghost del testo precedente sovrapposto esattamente al paragrafo (solo la coda che cambia)
          const oldTailWords = oldWords.slice(firstChangeIdx);
          if (oldTailWords.length > 0) {
            const ghost = document.createElement('span');
            ghost.className = 'story-block-ghost';
            ghost.setAttribute('aria-hidden', 'true');

            if (oldCap) {
              const ghostCap = document.createElement('span');
              ghostCap.className = 'block-story__dropcap story-ghost-hidden';
              ghostCap.textContent = oldCap;
              ghost.appendChild(ghostCap);
            }

            if (firstChangeIdx > 0) {
              const hiddenPrefix = document.createElement('span');
              hiddenPrefix.className = 'story-ghost-hidden';
              const prefixText =
                (oldCap && oldStartsWithSpace ? ' ' : '') + oldWords.slice(0, firstChangeIdx).join(' ');
              hiddenPrefix.textContent = prefixText;
              ghost.appendChild(hiddenPrefix);
            }

            const tailLeadingSpace = firstChangeIdx > 0 || (Boolean(oldCap) && oldStartsWithSpace);
            ghost.appendChild(
              document.createTextNode((tailLeadingSpace ? ' ' : '') + oldTailWords.join(' '))
            );

            el.appendChild(ghost);
            ghostNodes.push(ghost);
          }

          frag.appendChild(el);
          if (oldBlockTops.has(bIdx)) {
            blockShiftPairs.push({ el, oldTop: oldBlockTops.get(bIdx) });
          }
        });

        contentEl.innerHTML = '';
        contentEl.appendChild(frag);
        activeGhosts = ghostNodes;

        currentKey = targetKey;
        storyEl.dataset.storyCurrent = targetKey;

        // Scroll anchoring: mantiene stabile il blocco in lettura
        if (anchorIdx >= 0 && contentEl.children[anchorIdx]) {
          const newAnchorTop = contentEl.children[anchorIdx].getBoundingClientRect().top;
          const scrollDelta = newAnchorTop - anchorOldTop;
          if (Math.abs(scrollDelta) > 0.5) {
            window.scrollBy(0, scrollDelta);
          }
        }

        // Step 2 (FLIP Invert) solo a livello di blocco: letture in batch, poi scritture in batch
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

        // Step 3 (FLIP Play): doppio requestAnimationFrame per partenza perfettamente fluida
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

        // Rimuove i ghost non appena completata la dissolvenza in uscita
        if (ghostNodes.length > 0) {
          cleanupTimers.push(
            window.setTimeout(() => {
              removeGhosts();
            }, 440)
          );
        }

        // Rilascia i layer GPU dopo il completo assestamento della curva bezier
        cleanupTimers.push(
          window.setTimeout(() => {
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.remove('story-block--moving');
              movedBlocks[i].style.transform = '';
            }
          }, 720)
        );

        // Sfuma dolcemente il colore del layer tornando al colore naturale
        cleanupTimers.push(
          window.setTimeout(() => {
            for (let i = 0; i < tintedNodes.length; i++) {
              tintedNodes[i].classList.add('is-settled');
            }
          }, 1650)
        );

        // Ripristina il markup statico pulito (zero salto di impaginazione perché tutti gli span sono inline)
        cleanupTimers.push(
          window.setTimeout(() => {
            if (storyEl.dataset.storyCurrent !== targetKey) return;
            const liveChildren = Array.from(contentEl.children);
            for (let i = 0; i < animatedBlockIndices.length; i++) {
              const bIdx = animatedBlockIndices[i];
              const targetBlock = newBlocks[bIdx];
              const liveEl = liveChildren[bIdx];
              if (!targetBlock || !liveEl) continue;
              const cleanEl = createStaticBlockElement(targetBlock, bIdx === firstNewPIdx);
              if (cleanEl) {
                liveEl.replaceWith(cleanEl);
              }
            }
          }, 2950)
        );
      }

      document.addEventListener('marea:layers-change', (event) => {
        if (!storyEl.isConnected) return;
        const detail = event.detail || {};
        const activeLayers = Array.isArray(detail.activeLayers) ? detail.activeLayers : [];
        const targetBits = layersToBinary(activeLayers);
        const resolvedKey = resolveVersionKey(targetBits, versions);

        const toggledLayer = detail.toggledLayer || '';
        const lastActive = activeLayers.length > 0 ? activeLayers[activeLayers.length - 1] : '';
        const highlightColor =
          LAYER_COLORS[toggledLayer] ||
          LAYER_COLORS[lastActive] ||
          'var(--color-ink)';

        transitionToVersion(resolvedKey, highlightColor);
      });
    });
  }

  window.MareaInitStory = initMareaStory;
  initMareaStory(document);
})();
