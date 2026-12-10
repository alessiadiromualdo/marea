/* ==========================================================================
   Marea — Motore Storia Parametrica (.md binari 00000..11111)
   Ordine bit: 0=emozioni, 1=ambientazione, 2=animali, 3=meteo, 4=esoterismo
   Diff parola-per-parola con effetto assemblaggio e colorazione momentanea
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

  function extractParagraphs(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    const blocks = Array.from(tmp.children);
    if (blocks.length > 0) {
      return blocks.map((el) => ({
        tag: el.tagName.toLowerCase(),
        text: el.textContent || '',
        html: el.innerHTML || '',
      }));
    }
    const text = (tmp.textContent || '').trim();
    return text ? [{ tag: 'p', text, html: tmp.innerHTML }] : [];
  }

  // Tokenizza in parole + spazi per diff pulito che preserva la punteggiatura
  function tokenizeWords(text) {
    return (text || '').match(/\S+|\s+/g) || [];
  }

  // Diff LCS a livello di token (con fallback per testi lunghi divisi per frase)
  function computeTokenDiff(oldTokens, newTokens) {
    const n = oldTokens.length;
    const m = newTokens.length;

    // Ottimizzazione: rimuovi prefisso e suffisso comuni prima di costruire la matrice LCS
    let start = 0;
    while (start < n && start < m && oldTokens[start] === newTokens[start]) {
      start++;
    }
    let endOld = n - 1;
    let endNew = m - 1;
    while (endOld >= start && endNew >= start && oldTokens[endOld] === newTokens[endNew]) {
      endOld--;
      endNew--;
    }

    const prefix = oldTokens.slice(0, start).map((t) => ({ type: 'equal', value: t }));
    const suffix = oldTokens.slice(endOld + 1).map((t) => ({ type: 'equal', value: t }));

    const a = oldTokens.slice(start, endOld + 1);
    const b = newTokens.slice(start, endNew + 1);

    if (a.length === 0 && b.length === 0) {
      return prefix.concat(suffix);
    }
    if (a.length === 0) {
      return prefix.concat(b.map((t) => ({ type: 'insert', value: t })), suffix);
    }
    if (b.length === 0) {
      return prefix.concat(a.map((t) => ({ type: 'delete', value: t })), suffix);
    }

    // Limite di sicurezza per evitare matrici enormi su testi molto lunghi
    if (a.length * b.length > 220000) {
      return prefix.concat(
        a.map((t) => ({ type: 'delete', value: t })),
        b.map((t) => ({ type: 'insert', value: t })),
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
        middle.push({ type: 'equal', value: a[i] });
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
      middle.push({ type: 'delete', value: a[i++] });
    }
    while (j < b.length) {
      middle.push({ type: 'insert', value: b[j++] });
    }

    return prefix.concat(middle, suffix);
  }

  // Raggruppa token contigui dello stesso tipo per animare frasi/blocchi in modo armonico
  function groupOps(ops) {
    const grouped = [];
    for (const op of ops) {
      const last = grouped[grouped.length - 1];
      if (last && last.type === op.type) {
        last.value += op.value;
      } else {
        grouped.push({ type: op.type, value: op.value });
      }
    }
    return grouped;
  }

  function applyDropcapToElement(container) {
    const firstBlock = container.querySelector('p') || container.firstElementChild;
    if (!firstBlock) return;

    const walker = document.createTreeWalker(firstBlock, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && node.parentElement.classList.contains('story-frag--out')) {
        continue;
      }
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
          applyDropcapToElement(contentEl);
        }
        currentKey = targetKey;
        storyEl.dataset.storyCurrent = targetKey;
      }

      function transitionToVersion(targetKey, highlightColor) {
        if (!targetKey || targetKey === currentKey || !versions[targetKey]) {
          return;
        }

        clearTimers();

        if (reduceMotionQuery.matches) {
          renderInstant(targetKey);
          return;
        }

        const oldParagraphs = extractParagraphs(versions[currentKey] || '');
        const newParagraphs = extractParagraphs(versions[targetKey] || '');
        const maxLen = Math.max(oldParagraphs.length, newParagraphs.length);

        const frag = document.createDocumentFragment();
        const incomingNodes = [];
        const outgoingNodes = [];
        let insertChunkIdx = 0;

        for (let pIdx = 0; pIdx < maxLen; pIdx++) {
          const oldP = oldParagraphs[pIdx];
          const newP = newParagraphs[pIdx];

          if (!newP && oldP) {
            const outP = document.createElement(oldP.tag || 'p');
            outP.className = 'story-para story-para--out';
            outP.textContent = oldP.text;
            outgoingNodes.push(outP);
            frag.appendChild(outP);
            continue;
          }

          const pEl = document.createElement(newP.tag || 'p');

          if (!oldP) {
            const words = tokenizeWords(newP.text);
            words.forEach((token) => {
              if (/^\s+$/.test(token)) {
                pEl.appendChild(document.createTextNode(token));
                return;
              }
              const span = document.createElement('span');
              span.className = 'story-frag story-frag--in';
              span.style.setProperty('--story-layer-color', highlightColor);
              span.style.setProperty('--frag-delay', `${Math.min(insertChunkIdx * 14, 480)}ms`);
              span.textContent = token;
              insertChunkIdx++;
              incomingNodes.push(span);
              pEl.appendChild(span);
            });
            frag.appendChild(pEl);
            continue;
          }

          if (oldP.text === newP.text) {
            pEl.innerHTML = newP.html;
            frag.appendChild(pEl);
            continue;
          }

          const ops = groupOps(computeTokenDiff(tokenizeWords(oldP.text), tokenizeWords(newP.text)));

          ops.forEach((op) => {
            if (op.type === 'equal') {
              pEl.appendChild(document.createTextNode(op.value));
            } else if (op.type === 'delete') {
              if (/^\s+$/.test(op.value)) return;
              const outSpan = document.createElement('span');
              outSpan.className = 'story-frag story-frag--out';
              outSpan.textContent = op.value;
              outgoingNodes.push(outSpan);
              pEl.appendChild(outSpan);
            } else if (op.type === 'insert') {
              const subTokens = tokenizeWords(op.value);
              subTokens.forEach((token) => {
                if (/^\s+$/.test(token)) {
                  pEl.appendChild(document.createTextNode(token));
                  return;
                }
                const inSpan = document.createElement('span');
                inSpan.className = 'story-frag story-frag--in';
                inSpan.style.setProperty('--story-layer-color', highlightColor);
                inSpan.style.setProperty('--frag-delay', `${Math.min(insertChunkIdx * 16, 480)}ms`);
                inSpan.textContent = token;
                insertChunkIdx++;
                incomingNodes.push(inSpan);
                pEl.appendChild(inSpan);
              });
            }
          });

          frag.appendChild(pEl);
        }

        contentEl.innerHTML = '';
        contentEl.appendChild(frag);
        if (useDropcap) {
          applyDropcapToElement(contentEl);
        }

        currentKey = targetKey;
        storyEl.dataset.storyCurrent = targetKey;

        // Fase 1: scomposizione frammenti rimossi e assemblaggio frammenti inseriti
        requestAnimationFrame(() => {
          outgoingNodes.forEach((el) => el.classList.add('is-leaving'));
          incomingNodes.forEach((el) => el.classList.add('is-entering'));
        });

        // Rimuove dal DOM i frammenti usciti dopo la dissolvenza
        cleanupTimers.push(
          window.setTimeout(() => {
            outgoingNodes.forEach((el) => el.remove());
          }, 300)
        );

        // Fase 2: dissolve gradualmente il colore momentaneo del layer tornando al testo pulito
        cleanupTimers.push(
          window.setTimeout(() => {
            incomingNodes.forEach((el) => el.classList.add('is-settled'));
          }, 1650)
        );

        // Fase 3: ripulisce il DOM al markup pulito finale della versione (preservando eventuali link/corsivi Markdown)
        cleanupTimers.push(
          window.setTimeout(() => {
            if (storyEl.dataset.storyCurrent === targetKey) {
              renderInstant(targetKey);
            }
          }, 2900)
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
          '#D9D9D9';

        transitionToVersion(resolvedKey, highlightColor);
      });
    });
  }

  window.MareaInitStory = initMareaStory;
  initMareaStory(document);
})();
