# Regole del progetto Marea

## Workflow Git e GitHub (sempre attivo)
- **Repository remoto:** `https://github.com/alessiadiromualdo/marea.git` (branch `main`).
- **Dopo ogni modifica completata al sito** (template, blueprint, snippet, stili, script, asset o contenuti):
  1. Verifica i file modificati con `git status` per assicurarti di non includere file temporanei o sensibili (rispettando `.gitignore`, in particolare `site/accounts/`, `site/sessions/`, `site/cache/`, `site/config/.license`, `media/`).
  2. Esegui lo staging dei file pertinenti (`git add`).
  3. Crea un **commit con un messaggio personalizzato** e descrittivo in italiano che spieghi chiaramente cosa è stato aggiunto o modificato (es. `feat: aggiunta sezione home con parametri narrativi`).
  4. Esegui il push su GitHub (`git push origin main`).
- Segnala brevemente all'utente l'hash e il messaggio del commit appena pushato.

## Tipografia blocchi di testo (sempre attivo)
- Tutti i blocchi di testo del sito (`.block-text` e qualsiasi futuro blocco testo) mantengono di default `Parabole Text` Regular (`font-variation-settings: "wght" 64`), corpo `18px` e **interlinea fissa di `20px`** (`line-height: 20px`), salvo indicazioni diverse esplicite.
