# itsmp4 — Website

Statische Website (HTML/CSS/JS). Ein kleines Build-Skript erzeugt Projektseiten,
Navigation, Footer und alle SEO-Daten.

## Lokal ansehen

```bash
cd itsmp4_website
python3 tools/serve.py
```
Dann http://localhost:8642 öffnen. (Nicht `python3 -m http.server` verwenden –
damit spielt Safari Videos nicht oder nur mit Ton ab.)

## Nach jeder Änderung: Build

```bash
node tools/build.mjs
```

Das schreibt Titel, Beschreibungen, Schema.org-Daten, Navigation und Footer in
alle Seiten, erzeugt `/projekte/<name>.html` für jedes Projekt und aktualisiert
`sitemap.xml`, `robots.txt` und `llms.txt`.
Bereiche zwischen `<!-- build:… -->` und `<!-- /build:… -->` nicht von Hand
ändern – sie werden beim Build überschrieben.

## Seiten

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite: Hintergrundvideo mit Logo, «Play the work» und «Work» scrollen zum Mosaik mit allen Filmen direkt darunter (Anordnung rechnet der Build selbst, Vorschau beim Überfahren, Pop-up beim Klick) |
| `referenzen.html` | leitet auf die Filme der Startseite weiter (`/#work`), eine eigene Work-Seite gibt es nicht mehr |
| `eventvideo-luzern.html` | Leistungsseite Eventvideos & Aftermovies – Orofani läuft dort als Hauptfilm (`feature` in `PAGES`) |
| `videograf-luzern.html`, `videograf-zuerich.html` | Seiten für die Suche nach «Videograf Luzern» und «Videograf Zürich», mit Film und Fragen. Fragen in `<dl class="faq">` landen beim Build automatisch in Schema.org und `llms.txt` |
| `ueber-mich.html` | leitet auf die Startseite weiter (About gibt es nicht mehr) |
| `kontakt.html` | CONTACT – «Let’s connect.», E-Mail und Instagram |
| `impressum.html`, `datenschutz.html` | automatisch erzeugt – **Adresse in `LEGAL` (tools/build.mjs) ausfüllen** |
| `404.html` | Fehlerseite |
| `imagefilm-luzern.html`, `musikvideo-luzern.html` usw. | alte Leistungsseiten – leiten nur noch weiter (`REDIRECTS` in `tools/build.mjs`) |
| `projekte/<name>.html` | alte Projektseiten – leiten auf `/#<name>` weiter und öffnen dort den Film |

Die Adressen `referenzen.html`, `ueber-mich.html` und `kontakt.html` bleiben bewusst gleich,
damit bestehende Google-Treffer und Links weiter funktionieren.

## Projekte austauschen

Alles steht in **`assets/js/projects.js`**. Jeder Block `{ ... }` ist ein Projekt.
Auf der Seite erscheinen nur Titel, Kategorie und Monat/Jahr (aus `date`).
`subtitle` und `text` werden nur für Google verwendet.

Neuer Film als MP4 (H.264) in `assets/video/`, Vorschaubild in `assets/img/`.
Dazu einen kurzen, stummen Vorschau-Loop für die Work-Liste erzeugen:
```bash
ffmpeg -i assets/video/name.mp4 -t 10 -an -vf scale=1280:-2 -c:v libx264 -crf 26 -preset slow -profile:v high -level:v 3.1 -pix_fmt yuv420p -movflags +faststart assets/video/preview/name.mp4
```
Den ganzen Film web-tauglich machen (Level 4.0 läuft auf allen Geräten, auch iPhone/Safari):
```bash
ffmpeg -i videos/original.mp4 -c:v libx264 -crf 21 -preset slow -profile:v high -level:v 4.0 -pix_fmt yuv420p -maxrate 12M -bufsize 24M -c:a aac -b:a 192k -movflags +faststart assets/video/name.mp4
```
(Hochformat: `scale=720:-2`.) Danach `node tools/build.mjs` ausführen.

Tipp: `.mov` vom Mac web-tauglich machen:
```bash
avconvert -s input.mov -o assets/video/name.mp4 -p Preset1920x1080
```

## Anpassen

- **Domain, E-Mail, Instagram, Ort**: oben in `tools/build.mjs` (`SITE`)
- **Seitentitel & Beschreibungen**: `PAGES` in `tools/build.mjs`
- **Texte**: direkt in den HTML-Dateien
- **Farben/Schriften**: oben in `assets/css/style.css` (`:root`)

## Vor dem Hochladen
- Impressum: Postadresse in `LEGAL.address` (tools/build.mjs) eintragen und neu bauen – nötig, weil die Website jetzt Eventvideos anbietet
- Ordner `videos/` und `tools/` müssen nicht online

## Nach dem Hochladen

1. **Google Search Console**: `https://itsmp4.ch/sitemap.xml` neu einreichen, damit die alten Leistungsseiten schneller durch die neuen Seiten ersetzt werden
2. **Bing Webmaster Tools**: ebenfalls Sitemap einreichen
3. **Instagram-Bio** auf die Website verlinken

## SD-Karte im Seitenübergang

`assets/img/sd-karte-3d.webp` enthält 36 gerenderte Winkel (6 × 6) der Karte, `main.js` spielt sie ab.
Das Blender-Modell und die Skripte dazu liegen ausserhalb der Website im Ordner `sd-karte-3d`.
