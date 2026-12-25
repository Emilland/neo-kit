# Neo Kit

Premiere Pro və After Effects üçün hazır LUT-lar, keçidlər, text boxlar, altyazılar və effektlər.

> **İlkin versiya (0.1.0).** Tətbiq açılır və kitabxananı göstərir. Premiere paneli Premiere 27.0.1-də (Windows) tətbiqə qoşulur. After Effects paneli hələ real proqramda sınanmayıb, hazır paketlər də hələ əlavə olunmayıb.

**English:** Neo Kit is an early-stage toolkit of LUTs, transitions, text boxes and Azerbaijani subtitle styles for Premiere Pro and After Effects. The desktop app runs, and the Premiere panel connects to it in Premiere 27.0.1 on Windows. The After Effects panel has not been tested inside After Effects yet, and no ready-made packs are included yet. Ideas and bug reports are welcome in Issues.

## Qovluqlar

| Qovluq | İçində nə var |
|---|---|
| `app` | Kompüter tətbiqi (Electron) |
| `premiere` | Premiere Pro paneli (UXP) |
| `aftereffects` | After Effects paneli (ExtendScript) |
| `library` | LUT-lar və hazır şablonlar |
| `test` | Avtomatik yoxlamalar |

## İşə salmaq

Node.js lazımdır. VS Code-da **Terminal → New Terminal** aç:

```
npm.cmd install
npm.cmd start
```

`npm.cmd install` yalnız birinci dəfə lazımdır.

## Premiere paneli

1. Creative Cloud-dan **UXP Developer Tool** yüklə.
2. Premiere-də **Settings → Plugins → Enable developer mode** seç və Premiere-i yenidən aç.
3. UXP Developer Tool-da **Add Plugin** bas, `premiere/manifest.json` faylını seç, sonra **Load & Watch**.
4. Panel Premiere-də **Window → UXP Plugins → Neo Kit** menyusundadır.

## After Effects paneli

After Effects-də **File → Scripts → Run Script File** seç və `aftereffects/NeoKit.jsx` faylını aç.

## Yoxlamalar

```
npm.cmd test
```
