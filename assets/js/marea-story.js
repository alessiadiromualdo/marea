/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   Diff parola-per-parola con riarrangiamento laterale FLIP, capolettera fisso
   e supporto completo per titoli Markdown (h1–h6), citazioni, liste e divisori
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
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function layersToBinary(activeLayers) {
    const activeSet = new Set((activeLayers || []).map((k) => String(k).toLowerCase()));
    return LAYER_ORDER.map((key) => (activeSet.has(key) ? '1' : '0')).join('');
  }

  // Trova la versione esatta oppure il miglior sottoinsieme disponibile (funziona anche con meno layer/combinazioni)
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
      return prefix.concat(suffix);
    }

    if (a.length * b.length > 220000) {
      return prefix.concat(b.map((w) => ({ type: 'insert', value: w })), suffix);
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
        i++;
      } else {
        middle.push({ type: 'insert', value: b[j] });
        j++;
      }
    }
    while (j < b.length) {
      middle.push({ type: 'insert', value: b[j++] });
    }

    return prefix.concat(middle, suffix);
  }

  function applyDropcapToStaticHtml(container) {
    const firstParagraph = container.querySelector('p');
    if (!firstParagraph) return;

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

  // Misura le posizioni (FLIP "First") mantenendo il capolettera completamente fisso e fuori dagli span .story-word
  function measureCurrentWords(contentEl, oldBlocks, useDropcap) {
    const rectMap = new Map();
    const firstOldPIdx = useDropcap ? oldBlocks.findIndex((b) => b.tag === 'p') : -1;
    const hasWordSpans = contentEl.querySelector('.story-word') !== null;

    if (!hasWordSpans) {
      const measureFrag = document.createDocumentFragment();
      oldBlocks.forEach((oldB, bIdx) => {
        if (!TEXT_DIFF_TAGS.has(oldB.tag)) {
          const holder = document.createElement('div');
          holder.innerHTML = oldB.outerHTML;
          if (holder.firstElementChild) {
            measureFrag.appendChild(holder.firstElementChild);
          }
          return;
        }

        const el = document.createElement(oldB.tag);
        let textForWords = oldB.text;

        if (bIdx === firstOldPIdx) {
          const { cap, rest } = splitDropcapFromText(oldB.text);
          if (cap) {
            const capEl = document.createElement('span');
            capEl.className = 'block-story__dropcap';
            capEl.textContent = cap;
            el.appendChild(capEl);
            textForWords = rest;
          }
        }

        const words = extractWords(textForWords);
        const startsWithSpace = /^\s/.test(textForWords);
        words.forEach((w, wIdx) => {
          if (wIdx > 0 || (bIdx === firstOldPIdx && startsWithSpace)) {
            el.appendChild(document.createTextNode(' '));
          }
          const span = document.createElement('span');
          span.className = 'story-word';
          span.dataset.bidx = String(bIdx);
          span.dataset.widx = String(wIdx);
          span.textContent = w;
          el.appendChild(span);
        });

        measureFrag.appendChild(el);
      });

      contentEl.innerHTML = '';
      contentEl.appendChild(measureFrag);
    } else {
      Array.from(contentEl.children).forEach((blockEl, bIdx) => {
        blockEl.querySelectorAll('.story-word').forEach((span, wIdx) => {
          span.dataset.bidx = String(bIdx);
          span.dataset.widx = String(wIdx);
        });
      });
    }

    contentEl.querySelectorAll('.story-word').forEach((span) => {
      const key = `${span.dataset.bidx}:${span.dataset.widx}`;
      rectMap.set(key, span.getBoundingClientRect());
    });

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

      const useDropcap = storyEl.dataset.storyDropcap !== 'false';
      let currentKey = storyEl.dataset.storyCurrent || '00000';
      let cleanupTimers = [];

      function clearTimers() {
        cleanupTimers.forEach((id) => window.clearTimeout(id));
        cleanupTimers = [];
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

        clearTimers();

        if (reduceMotionQuery.matches) {
          renderInstant(targetKey);
          return;
        }

        const oldBlocks = extractBlocks(versions[currentKey] || '');
        const newBlocks = extractBlocks(versions[targetKey] || '');
        const firstOldPIdx = useDropcap ? oldBlocks.findIndex((b) => b.tag === 'p') : -1;
        const firstNewPIdx = useDropcap ? newBlocks.findIndex((b) => b.tag === 'p') : -1;

        // FLIP Step 1 (First): misura le parole correnti con capolettera ancorato e fermo
        const oldRects = measureCurrentWords(contentEl, oldBlocks, useDropcap);

        // FLIP Step 2 (Last): costruisce il nuovo DOM
        const frag = document.createDocumentFragment();
        const stayPairs = [];
        const incomingNodes = [];
        const shiftPx = toggledOn ? '14px' : '-14px';
        let insertIdx = 0;

        newBlocks.forEach((newB, bIdx) => {
          if (!TEXT_DIFF_TAGS.has(newB.tag)) {
            const holder = document.createElement('div');
            holder.innerHTML = newB.outerHTML;
            if (holder.firstElementChild) {
              frag.appendChild(holder.firstElementChild);
            }
            return;
          }

          const el = document.createElement(newB.tag);
          const oldB = oldBlocks[bIdx] && oldBlocks[bIdx].tag === newB.tag ? oldBlocks[bIdx] : null;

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

              // Se la lettera iniziale cambia, si colora sul posto senza spostarsi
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

          ops.forEach((op, wIdx) => {
            if (wIdx > 0 || (hasAnchoredDropcap && startsWithSpace)) {
              el.appendChild(document.createTextNode(' '));
            }
            const span = document.createElement('span');
            span.dataset.bidx = String(bIdx);
            span.dataset.widx = String(wIdx);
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
              span.style.setProperty('--word-shift', shiftPx);
              span.style.setProperty('--word-delay', `${Math.min(insertIdx * 10, 260)}ms`);
              insertIdx++;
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

        // FLIP Step 3 (Invert): calcola lo spostamento solo sulle parole (.story-word--stay), mai sul capolettera
        const movedStayNodes = [];
        stayPairs.forEach(({ el, oldRect }) => {
          const newRect = el.getBoundingClientRect();
          const dx = oldRect.left - newRect.left;
          const dy = oldRect.top - newRect.top;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
            movedStayNodes.push(el);
          }
        });

        void contentEl.offsetWidth;

        // FLIP Step 4 (Play)
        requestAnimationFrame(() => {
          movedStayNodes.forEach((el) => {
            el.classList.add('is-moving');
            el.style.transform = 'translate3d(0, 0, 0)';
          });
          incomingNodes.forEach((el) => {
            el.classList.add('is-entering');
          });
        });

        // Sfuma dolcemente il colore del layer tornando al colore naturale
        cleanupTimers.push(
          window.setTimeout(() => {
            incomingNodes.forEach((el) => el.classList.add('is-settled'));
          }, 1800)
        );

        // Ripristina il markup pulito della versione (preservando link/corsivi/grassetti Markdown)
        cleanupTimers.push(
          window.setTimeout(() => {
            if (storyEl.dataset.storyCurrent === targetKey) {
              renderInstant(targetKey);
            }
          }, 3050)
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
