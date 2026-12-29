# Vedlikehold

Appen bruker vanlige skript i rekkefølgen angitt nederst i `index.html`. Globale funksjoner brukes fortsatt av knappene i visningen. Startlogikken ligger i `js/start.js`.

- `js/catalog.js` inneholder startkatalogen.
- `js/data.js` leser og normaliserer lokale data.
- `js/songs.js`, `js/gigs.js` og `js/setlists.js` håndterer de respektive sidene.
- `js/spotify.js` håndterer Spotify.
- `js/storage.js` håndterer felles lagring i Supabase.
- `css/app.css` samler stilreglene i opprinnelig rekkefølge.

Kjør `node tests/smoke.cjs` for en enkel kontroll av rendering og lokal databevaring. Testen bruker et simulert dokument og kontakter ingen eksterne tjenester.

Ved publisering av endringer i appfilene, oppdater cache-versjonen og listen over appfiler i `sw.js`. Kontroller også visningen i en nettleser på mobil og PC.
