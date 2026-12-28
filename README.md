# Fellbruch

Schneller 3D-Shooter im Browser gegen Bots: Schieß, solange du Mensch bist. Reiß, solange du Wolf bist.

## Als App auf dem Handy

- iPhone: Seite in Safari öffnen, „Teilen“, „Zum Home-Bildschirm“, dann über das Symbol starten
- Android: Seite in Chrome öffnen, Menü, „Zum Startbildschirm hinzufügen“

## Herkunft des Materials

Die Soldaten und ihre Laufbewegungen (`assets/h_*`) stammen aus [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, siehe `vendor/rocketbox-LICENSE.txt`). Hoheitszeichen und Namen sind entfernt, die Uniformen umgefärbt. Neu erzeugen: `tools/human_tex.py`, `tools/humans.mjs`.

Alle übrigen Dateien in `assets/` stammen von [Poly Haven](https://polyhaven.com) (CC0). Die Namen der Dateien entsprechen den dortigen Namen, `s_tag` ist kloofendal_48d_partly_cloudy_puresky, `trees` (verschneit) und `trees_g` (grün) sind aus fir_sapling und pine_sapling_small gerendert. Neu erzeugen: `tools/fetch_assets.py`, `tools/sky.py`, `tools/convert.mjs`, `tools/trees.js`.
3D-Bibliothek: three.js (MIT, siehe `vendor/three-LICENSE.txt`).
