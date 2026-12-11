/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   Diff parola-per-parola limitato al viewport con scroll anchoring, FLIP fluido,
   capolettera fisso e supporto completo per titoli, citazioni, liste e divisori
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
  const VIEWPORT_BUFFER = 180;
  const MAX_FLIP_DISTANCE = 180;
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

  // Diff LCS a livello di parola, restituendo anche l'indice nella versione precedente (oldIdx) per FLIP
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
      prefix.push({ type: 'equal', value: newWords[k], oldIdx: k });
    }

    const suffix = [];
    for (let k = endNew + 1, ok = endOld + 1; k < m; k++, ok++) {
      suffix.push({ type: 'equal', value: newWords[k], oldIdx: ok });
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
      return prefix.concat(a.map((w, idx) => ({ type: 'delete', value: w, oldIdx: start + idx })), suffix);
    }

    if (a.length * b.length > 220000) {
      return prefix.concat(
        a.map((w, idx) => ({ type: 'delete', value: w, oldIdx: start + idx })),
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
        middle.push({ type: 'equal', value: b[j], oldIdx: start + i });
        i++;
        j++;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
        middle.push({ type: 'delete', value: a[i], oldIdx: start + i });
        i++;
      } else {
        middle.push({ type: 'insert', value: b[j] });
        j++;
      }
    }
    while (i < a.length) {
      middle.push({ type: 'delete', value: a[i], oldIdx: start + i });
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

  // Avvolge in .story-word SOLO i blocchi visibili che sono effettivamente cambiati
  function measureVisibleChangedWords(contentEl, oldBlocks, changedVisibleIndices, firstOldPIdx) {
    const rectMap = new Map();
    if (changedVisibleIndices.size === 0) return rectMap;

    const children = Array.from(contentEl.children);
    const spansToMeasure = [];

    // Pass 1 (Write): sostituisce con span .story-word solo i blocchi visibili cambiati che non hanno già span
    changedVisibleIndices.forEach((bIdx) => {
      const currentEl = children[bIdx];
      const oldB = oldBlocks[bIdx];
      if (!currentEl || !oldB) return;

      const existingSpans = currentEl.querySelectorAll('.story-word');
      if (existingSpans.length > 0) {
        existingSpans.forEach((span, wIdx) => {
          spansToMeasure.push({ key: `${bIdx}:${wIdx}`, el: span });
        });
        return;
      }

      const measureEl = document.createElement(oldB.tag);
      let textForWords = oldB.text;

      if (bIdx === firstOldPIdx) {
        const { cap, rest } = splitDropcapFromText(oldB.text);
        if (cap) {
          const capEl = document.createElement('span');
          capEl.className = 'block-story__dropcap';
          capEl.textContent = cap;
          measureEl.appendChild(capEl);
          textForWords = rest;
        }
      }

      const words = extractWords(textForWords);
      const startsWithSpace = /^\s/.test(textForWords);
      words.forEach((w, wIdx) => {
        if (wIdx > 0 || (bIdx === firstOldPIdx && startsWithSpace)) {
          measureEl.appendChild(document.createTextNode(' '));
        }
        const span = document.createElement('span');
        span.className = 'story-word';
        span.textContent = w;
        measureEl.appendChild(span);
        spansToMeasure.push({ key: `${bIdx}:${wIdx}`, el: span });
      });

      currentEl.replaceWith(measureEl);
    });

    // Pass 2 (Read): un'unica lettura batch dei rect solo sulle parole visibili
    for (let i = 0; i < spansToMeasure.length; i++) {
      const item = spansToMeasure[i];
      rectMap.set(item.key, item.el.getBoundingClientRect());
    }

    return rectMap;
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
      let activeGhostLayer = null;

      function removeGhostLayer() {
        if (activeGhostLayer && activeGhostLayer.parentNode) {
          activeGhostLayer.parentNode.removeChild(activeGhostLayer);
        }
        activeGhostLayer = null;
      }

      function clearPending() {
        cleanupTimers.forEach((id) => window.clearTimeout(id));
        cleanupTimers = [];
        pendingRafs.forEach((id) => window.cancelAnimationFrame(id));
        pendingRafs = [];
        removeGhostLayer();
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

      function transitionToVersion(targetKey, highlightColor, toggledOn) {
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

        // Step 0: individua i blocchi visibili nel viewport e l'ancora di scroll (prima di toccare il DOM)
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

        // Individua quali blocchi visibili hanno realmente subito modifiche di testo
        const changedVisibleIndices = new Set();
        visibleIndices.forEach((bIdx) => {
          const oldB = oldBlocks[bIdx];
          const newB = newBlocks[bIdx];
          if (
            oldB &&
            newB &&
            oldB.tag === newB.tag &&
            TEXT_DIFF_TAGS.has(newB.tag) &&
            oldB.text !== newB.text
          ) {
            changedVisibleIndices.add(bIdx);
          }
        });

        // Step 1 (FLIP First): misura solo le parole dei blocchi visibili effettivamente modificati
        const oldRects = measureVisibleChangedWords(
          contentEl,
          oldBlocks,
          changedVisibleIndices,
          firstOldPIdx
        );

        // Step 2 (FLIP Last): costruisce il nuovo DOM
        // - Blocchi fuori viewport o invariati -> HTML statico pulito (0 span, 0 layer GPU)
        // - Blocchi visibili modificati -> diff parola-per-parola
        const frag = document.createDocumentFragment();
        const stayPairs = [];
        const blockShiftPairs = [];
        const incomingNodes = [];
        const deletedSpecs = [];
        const shiftY = toggledOn ? '4px' : '-4px';

        newBlocks.forEach((newB, bIdx) => {
          const isVisible = visibleIndices.has(bIdx);
          const oldB = oldBlocks[bIdx] && oldBlocks[bIdx].tag === newB.tag ? oldBlocks[bIdx] : null;
          const isChangedText =
            isVisible &&
            TEXT_DIFF_TAGS.has(newB.tag) &&
            (!oldB || oldB.text !== newB.text);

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

          const el = document.createElement(newB.tag);
          let oldTextForWords = oldB ? oldB.text : '';
          let newTextForWords = newB.text;
          let hasAnchoredDropcap = false;

          if (bIdx === firstNewPIdx) {
            const newSplit = splitDropcapFromText(newB.text);
            if (newSplit.cap) {
              hasAnchoredDropcap = true;
              const capEl = document.createElement('span');
              capEl.className = 'block-story__dropcap';
              capEl.textContent = newSplit.cap;

              const oldSplit = oldB && bIdx === firstOldPIdx ? splitDropcapFromText(oldB.text) : { cap: '' };
              if (oldSplit.cap && oldSplit.cap !== newSplit.cap) {
                capEl.classList.add('block-story__dropcap--tinted');
                capEl.style.setProperty('--story-layer-color', highlightColor);
                incomingNodes.push(capEl);
              }

              el.appendChild(capEl);
              newTextForWords = newSplit.rest;
              if (oldB && bIdx === firstOldPIdx) {
                oldTextForWords = splitDropcapFromText(oldB.text).rest;
              }
            }
          }

          const oldWords = oldB ? extractWords(oldTextForWords) : [];
          const newWords = extractWords(newTextForWords);
          const ops = computeWordDiff(oldWords, newWords);
          const startsWithSpace = /^\s/.test(newTextForWords);
          let blockInsertIdx = 0;
          let renderedCount = 0;

          ops.forEach((op) => {
            if (op.type === 'delete') {
              const oldRect = oldRects.get(`${bIdx}:${op.oldIdx}`);
              if (
                oldRect &&
                deletedSpecs.length < 140 &&
                oldRect.bottom >= -40 &&
                oldRect.top <= vh + 40
              ) {
                deletedSpecs.push({ value: op.value, oldRect });
              }
              return;
            }

            if (renderedCount > 0 || (hasAnchoredDropcap && startsWithSpace)) {
              el.appendChild(document.createTextNode(' '));
            }
            renderedCount++;

            const span = document.createElement('span');
            span.textContent = op.value;

            if (op.type === 'equal') {
              span.className = 'story-word story-word--stay';
              const oldRect = oldRects.get(`${bIdx}:${op.oldIdx}`);
              if (oldRect) {
                stayPairs.push({ el: span, oldRect });
              }
            } else {
              span.className = 'story-word story-word--in';
              span.style.setProperty('--story-layer-color', highlightColor);
              span.style.setProperty('--word-shift-y', shiftY);
              span.style.setProperty('--word-delay', `${Math.min(blockInsertIdx * 6, 110)}ms`);
              blockInsertIdx++;
              incomingNodes.push(span);
            }

            el.appendChild(span);
          });

          frag.appendChild(el);
        });

        contentEl.innerHTML = '';
        contentEl.appendChild(frag);

        currentKey = targetKey;
        storyEl.dataset.storyCurrent = targetKey;

        // Scroll anchoring: mantiene fermo sullo schermo il blocco che l'utente sta leggendo
        if (anchorIdx >= 0 && contentEl.children[anchorIdx]) {
          const newAnchorTop = contentEl.children[anchorIdx].getBoundingClientRect().top;
          const scrollDelta = newAnchorTop - anchorOldTop;
          if (Math.abs(scrollDelta) > 0.5) {
            window.scrollBy(0, scrollDelta);
          }
        }

        // Crea overlay leggero per le parole rimosse (dissolvenza fluida prima che il testo si richiuda)
        const ghostNodes = [];
        if (deletedSpecs.length > 0) {
          const storyRect = storyEl.getBoundingClientRect();
          const ghostLayer = document.createElement('div');
          ghostLayer.className = 'story-word-ghost-layer';
          ghostLayer.setAttribute('aria-hidden', 'true');

          for (let i = 0; i < deletedSpecs.length; i++) {
            const { value, oldRect } = deletedSpecs[i];
            const ghost = document.createElement('span');
            ghost.className = 'story-word-ghost';
            ghost.textContent = value;
            ghost.style.left = `${(oldRect.left - storyRect.left).toFixed(2)}px`;
            ghost.style.top = `${(oldRect.top - storyRect.top).toFixed(2)}px`;
            ghostLayer.appendChild(ghost);
            ghostNodes.push(ghost);
          }

          storyEl.appendChild(ghostLayer);
          activeGhostLayer = ghostLayer;
        }

        // Step 3 (FLIP Invert): prima TUTTE le letture, poi TUTTE le scritture (zero layout thrashing)
        const stayMeasurements = stayPairs.map((pair) => ({
          el: pair.el,
          oldRect: pair.oldRect,
          newRect: pair.el.getBoundingClientRect(),
        }));
        const blockMeasurements = blockShiftPairs.map((pair) => ({
          el: pair.el,
          oldTop: pair.oldTop,
          newTop: pair.el.getBoundingClientRect().top,
        }));

        const movedStayNodes = [];
        const wrappedNodes = [];
        const movedBlocks = [];
        const moveDelay = ghostNodes.length > 0 && !toggledOn ? '40ms' : '0ms';

        for (let i = 0; i < blockMeasurements.length; i++) {
          const { el, oldTop, newTop } = blockMeasurements[i];
          const dy = oldTop - newTop;
          if (Math.abs(dy) > 0.5 && Math.abs(dy) < 420) {
            el.style.setProperty('--move-delay', moveDelay);
            el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
            movedBlocks.push(el);
          }
        }

        for (let i = 0; i < stayMeasurements.length; i++) {
          const { el, oldRect, newRect } = stayMeasurements[i];
          const dx = oldRect.left - newRect.left;
          const dy = oldRect.top - newRect.top;
          const dist = Math.hypot(dx, dy);

          if (dist <= 0.5) continue;

          // Se la parola è andata a capo su un'altra riga saltando orizzontalmente,
          // scivola dolcemente solo lungo l'asse verticale senza volare sopra il testo
          if (Math.abs(dy) > 6 && Math.abs(dx) > 100) {
            const softDy = Math.max(-28, Math.min(28, dy * 0.55));
            el.classList.add('story-word--rewrap');
            el.style.setProperty('--move-delay', moveDelay);
            el.style.transform = `translate3d(0, ${softDy.toFixed(2)}px, 0)`;
            wrappedNodes.push(el);
          } else if (dist <= MAX_FLIP_DISTANCE) {
            el.style.setProperty('--move-delay', moveDelay);
            el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
            movedStayNodes.push(el);
          } else {
            const clampedDy = Math.max(-120, Math.min(120, dy));
            el.style.setProperty('--move-delay', moveDelay);
            el.style.transform = `translate3d(0, ${clampedDy.toFixed(2)}px, 0)`;
            movedStayNodes.push(el);
          }
        }

        // Step 4 (FLIP Play): doppio requestAnimationFrame per garantire il paint dello stato iniziale
        const raf1 = window.requestAnimationFrame(() => {
          const raf2 = window.requestAnimationFrame(() => {
            for (let i = 0; i < ghostNodes.length; i++) {
              ghostNodes[i].classList.add('is-leaving');
            }
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.add('story-block--moving');
              movedBlocks[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < movedStayNodes.length; i++) {
              movedStayNodes[i].classList.add('is-moving');
              movedStayNodes[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < wrappedNodes.length; i++) {
              wrappedNodes[i].classList.add('is-entering');
              wrappedNodes[i].style.transform = 'translate3d(0, 0, 0)';
            }
            for (let i = 0; i < incomingNodes.length; i++) {
              incomingNodes[i].classList.add('is-entering');
            }
          });
          pendingRafs.push(raf2);
        });
        pendingRafs.push(raf1);

        // Rimuove il layer ghost non appena le parole uscenti sono svanite
        if (ghostNodes.length > 0) {
          cleanupTimers.push(
            window.setTimeout(() => {
              removeGhostLayer();
            }, 360)
          );
        }

        // Rilascia i layer GPU appena termina il movimento (evita sovraccarico memoria)
        cleanupTimers.push(
          window.setTimeout(() => {
            for (let i = 0; i < movedBlocks.length; i++) {
              movedBlocks[i].classList.remove('story-block--moving');
              movedBlocks[i].style.transform = '';
            }
            for (let i = 0; i < movedStayNodes.length; i++) {
              movedStayNodes[i].classList.remove('is-moving');
              movedStayNodes[i].style.transform = '';
            }
            for (let i = 0; i < wrappedNodes.length; i++) {
              wrappedNodes[i].classList.remove('story-word--rewrap', 'is-entering');
              wrappedNodes[i].style.transform = '';
            }
          }, 680)
        );

        // Sfuma dolcemente il colore del layer tornando al colore naturale
        cleanupTimers.push(
          window.setTimeout(() => {
            for (let i = 0; i < incomingNodes.length; i++) {
              incomingNodes[i].classList.add('is-settled');
            }
          }, 1650)
        );

        // Ripristina il markup pulito solo sui blocchi visibili modificati (preservando link/corsivi/grassetti)
        cleanupTimers.push(
          window.setTimeout(() => {
            if (storyEl.dataset.storyCurrent !== targetKey) return;
            const liveChildren = Array.from(contentEl.children);
            changedVisibleIndices.forEach((bIdx) => {
              const targetBlock = newBlocks[bIdx];
              const liveEl = liveChildren[bIdx];
              if (!targetBlock || !liveEl) return;
              const cleanEl = createStaticBlockElement(targetBlock, bIdx === firstNewPIdx);
              if (cleanEl) {
                liveEl.replaceWith(cleanEl);
              }
            });
          }, 2800)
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

        transitionToVersion(resolvedKey, highlightColor, detail.toggledOn !== false);
      });
    });
  }

  window.MareaInitStory = initMareaStory;
  initMareaStory(document);
})();
