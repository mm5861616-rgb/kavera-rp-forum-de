# KAVERA Roleplay Forum (GitHub Pages)

Fertiges Forum ohne Server und ohne Datenbank. Alles läuft direkt im Browser.

## Hochladen

1. Auf GitHub ein neues Repository anlegen (z. B. `kavera-forum`).
2. Diese Dateien hochladen (7 Dateien, Ordner `assets` mit enthalten):
   - `index.html`
   - `style.css`
   - `app.js`
   - `local-api.js`
   - `README.md`
   - `assets/banner.gif`
   - `assets/k-mark.gif`
3. Im Repository: **Settings → Pages** → *Source*: `Deploy from a branch` → Branch `main`, Ordner `/ (root)` → **Save**.
4. Nach etwa einer Minute ist das Forum erreichbar unter
   `https://DEINNAME.github.io/kavera-forum/`

Wichtig: `index.html`, `style.css`, `app.js`, `local-api.js` müssen im Hauptordner liegen, `assets` als Unterordner.

## Erster Start

- Beim ersten Aufruf legt sich das Forum selbst an: 11 Bereiche, 4 Ränge und drei Beispielthemen.
- **Das erste Konto, das du registrierst, wird Projektinhaber** (darf Ränge vergeben).
  Danach registrierte Konten sind normale Mitglieder.
- Zum Zurücksetzen im Browser die Entwicklerkonsole öffnen und
  `localStorage.removeItem('kavera_forum_v1')` ausführen, dann die Seite neu laden.

## Grenzen

- Alle Beiträge, Konten und Ränge liegen im **localStorage des jeweiligen Browsers**.
  Jeder Besucher sieht also nur seine eigenen Daten – es gibt keinen gemeinsamen Server.
- Für ein Forum, in dem alle Mitglieder dieselben Themen sehen, wird ein Backend
  (Vercel-Version mit PostgreSQL) oder ein Dienst wie Supabase benötigt.
- Passwörter werden lokal gehasht, sind aber nicht sicher wie auf einem echten Server.
