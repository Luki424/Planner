# Rückkopplungen im Haushaltsabgleich prüfen

Der Test verwendet die echte `useSync`-Implementierung und den echten Store in React im Browser. Firebase ist für diesen Test vollständig durch einen lokalen Test-Doppelgänger ersetzt. Alle Einträge sind erfunden, der Test blockiert Anfragen an externe Server. Er benötigt weder einen Firebase-Account noch echte Haushaltsdaten.

1. Im Projekt die Lockfile-Abhängigkeiten installieren. Playwright separat bereitstellen (siehe `pruefungen/README.md`).
2. Server starten: `npx vite --config pruefungen/sync-rueckkopplung/vite.config.mts`
3. In einem zweiten Terminal: `node pruefungen/sync-rueckkopplung/check.mjs`

Optional `PLAYWRIGHT_PACKAGE` und `PLAYWRIGHT_CHROMIUM` wie in den anderen Browserprüfungen setzen. Der lokale Testport ist 5188.

Geprüft werden erste Cache-Antworten, bestätigte Serverdaten, eingehende Änderungen ohne Rück-Upload, lokale Schreibvorgänge, reine Metadaten-Bestätigungen, ausstehender Abgleich, entfernte Einträge, Einstellungen und eine simulierte Kontingent-Ablehnung ohne erneuten falschen Upload. Die echte Firebase-Backend-Verbindung ist nicht Bestandteil dieses Tests.
