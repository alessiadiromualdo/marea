# Regole del progetto Marea

## Workflow Git e GitHub (sempre attivo)
- **Repository remoto:** `https://github.com/alessiadiromualdo/marea.git` (branch `main`).
- **Dopo ogni modifica completata al sito** (template, blueprint, snippet, stili, script, asset o contenuti):
  1. Verifica i file modificati con `git status` per assicurarti di non includere file temporanei o sensibili (rispettando `.gitignore`, in particolare `site/accounts/`, `site/sessions/`, `site/cache/`, `site/config/.license`, `media/`).
  2. Esegui lo staging dei file pertinenti (`git add`).
  3. Crea un **commit con un messaggio personalizzato** e descrittivo in italiano che spieghi chiaramente cosa è stato aggiunto o modificato (es. `feat: aggiunta sezione home con parametri narrativi`).
  4. Esegui il push su GitHub (`git push origin main`).
- Segnala brevemente all'utente l'hash e il messaggio del commit appena pushato.

## Tipografia e font del sito (sempre attivo)
- **Titoli (principali e di sezione):** usare **sempre `Parabole Display`** (`var(--font-display)`, `assets/fonts/parabole-variabledisplay.ttf`). Ogni volta che l'utente chiede un "titolo", va usato questo font.
- **Testi e sottotitoli:** usare `Parabole Text` (`var(--font-text)`, `assets/fonts/parabole-variabletext.ttf`). Tutti i blocchi di testo del sito (`.block-text` e qualsiasi futuro blocco testo) mantengono di default `Parabole Text` Regular (`font-variation-settings: "wght" 64`), corpo `18px` e **interlinea fissa di `20px`** (`line-height: 20px`), salvo indicazioni diverse esplicite.
- **Storia narrativa parametrizzata:** usare esclusivamente `ABC Gramercy` (`var(--font-story)`).

## Verifiche e test nel browser (sempre attivo)
- **Non eseguire test o verifiche nel browser** (non avviare il subagent `browser` né aprire pagine per verificare le modifiche UI): l'utente effettua personalmente tutte le verifiche nel browser.
- Limitarsi a controlli rapidi lato codice/sintassi (es. `php -l`) salvo richiesta esplicita dell'utente di usare il browser.

## Server locale / localhost su rete LAN (sempre attivo)
- Quando si avvia il server di sviluppo PHP per Kirby, **non usare `localhost:8000` né `0.0.0.0:8000`**:
  - `localhost` non è accessibile da mobile;
  - `0.0.0.0` fa generare a Kirby URL assoluti con `http://0.0.0.0:8000/...`, impedendo il caricamento di CSS, JS, font, immagini e link su mobile.
- Rilevare sempre l'IP locale corrente del Mac sulla rete Wi-Fi (es. `ifconfig | grep "inet " | grep -v 127.0.0.1`) e avviare il server direttamente su quell'IP: `php -S <IP_LOCALE>:8000 kirby/router.php`.
- Condividere con l'utente l'indirizzo `http://<IP_LOCALE>:8000` (e `http://<IP_LOCALE>:8000/panel`) così da poterlo aprire sia da Mac sia da cellulare sulla stessa rete.
