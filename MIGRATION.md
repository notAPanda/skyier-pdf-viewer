# Migracja pdf.js 2.3.200 → 6.5.438 (POC)

Gałąź `pdfjs-6-poc`. Celem jest sprawdzenie realnego nakładu pracy przy przejściu
na aktualne pdf.js, bez ruszania produkcji.

## Co jest na gałęzi

| Ścieżka | Opis |
| --- | --- |
| `index.html` | Kopia `viewer.html` z pdf.js 6.5.438 + poprawki (viewport, ścieżki, przycisk fullscreen, ukryty bookmark). |
| `pdfjs-6/web/` | Vendorowany `web/` z dist 6.5.438 (`viewer.mjs`, `viewer.css`, `locale`, `images`, `cmaps`, `standard_fonts`, `wasm`, `iccs`). |
| `pdfjs-6/build/` | Vendorowane `pdf.mjs`, `pdf.worker.mjs`, `pdf.sandbox.mjs`, `pdf.renderer.mjs`. |
| `pdfjs-6/web/custom.js` | Warstwa konfiguracji: ścieżki assetów, `?url=`, locale, opcje produktowe. |
| `pdfjs-6/web/custom.css` | Nakładka na stockowy CSS (ikona fullscreen, kolory, hand tool, ukrycia). |
| `pdf-viewer/` | Stary viewer 2.3.200 — zostawiony wyłącznie jako referencja. Do usunięcia po akceptacji. |

## Uruchomienie

```sh
python3 -m http.server 8932
# http://localhost:8932/index.html?url=<zakodowany URL PDF-a>
```

## Przeniesione z obecnego viewera

| Funkcja | Status | Jak |
| --- | --- | --- |
| Otwieranie PDF przez `?url=` | ✅ | `custom.js` ustawia `defaultUrl`; wspierane też `?file=` |
| PDF-y cross-origin | ✅ | Patch `validateFileURL` w vendorowanym `viewer.mjs` (stary viewer miał to samo) |
| Domyślne narzędzie „rączka” | ✅ | `cursorToolOnLoad: 1` |
| Domyślny zoom `page-width` | ✅ | `defaultZoomValue: 'page-width'` |
| Polski interfejs | ✅ | `localeProperties: { lang: 'pl' }` + pliki `.ftl` |
| Brak pobierania | ✅ | `supportsDownloading: false` |
| Brak drukowania | ✅ | `supportsPrinting: false` |
| Brak przycisku bookmark | ✅ | Ukryty w DOM (viewer.mjs binduje do niego listenery bezwarunkowo) |
| Brak „Open file” w Tools | ✅ | Ukryty w `custom.css` |
| Brak edytora adnotacji (jak w 2.3) | ✅ | `annotationEditorMode: -1` |
| Fullscreen w głównym toolbarze | ✅ | Nowy `#presentationModeMain` + fallback „Tryb prezentacji” w Tools |
| Pinch-to-zoom | ✅ | Natywny w 6.x (`supportsPinchToZoom: true`) + `user-scalable=yes` |
| Brak CDN | ✅ | Wszystkie assety vendorowane lokalnie |
| CSP | ✅ | Zachowane `script-src 'self'`; custom.js jako plik zewnętrzny |
| Zaznaczanie tekstu przy panowaniu | ✅ | `user-select: none` na warstwie tekstowej przy aktywnym hand toolu |

## Wymaga decyzji / dokończenia

- [ ] **Wygląd**: POC zostawia nowy, 32-px toolbar i ikony z 6.x. Stary viewer miał
      pasek 58 px i własny zestaw inline SVG. Trzeba wybrać: adoptujemy nowy wygląd
      czy portujemy stary CSS/ikony (większy nakład, ryzyko regresji).
- [ ] **Branding**: `#filestackBranding--bottom` / klasy `whitelabel` nie zostały
      przeniesione. W starym kodzie pasek i tak był ukryty przez `whitelabel`, ale
      jeśli host tego oczekuje, trzeba dodać.
- [ ] **Sidebar**: 6.x ma nowy „Manage pages” (views manager) zamiast starych
      przełączników miniatur/outline. Do decyzji produktowej i ostylowania.
- [ ] **Funkcje 6.x domyślnie włączone**: ciemny motyw (`light-dark()`), nowe skróty,
      inne renderowanie warstwy tekstowej. Do przeglądu.
- [ ] **Języki**: POC wymusza `pl`. Jeśli potrzebny wybór języka, przełączyć na
      `navigator.language`; pełne `locale/` już jest vendorowane.
- [ ] **Patch `validateFileURL`**: przy każdej aktualizacji pdf.js trzeba go
      odtworzyć. Alternatywa: same-origin proxy dla PDF-ów (czyściej, ale zmiana
      architektury hosta).
- [ ] **Worker rendering**: `pdf.renderer.mjs` jest vendorowany, ale
      `disableWorkerRendering` ma domyślnie `true`. Po testach wydajności warto
      rozważyć włączenie.
- [ ] **Testy PDF-ów**: CJK (cmaps), standard fonts, ICC, formularze, XFA, podpis
      cyfrowy, duże pliki, PDF-y z hasłem.
- [ ] **Mobile**: test na realnym iOS Safari i Android Chrome (pinch, momentum,
      obrót ekranu, toolbar przy 390 px).
- [ ] **Embedding**: jeśli viewer jest w iframe, fullscreen wymaga
      `allow="fullscreen"` / `allowfullscreen` po stronie hosta.
- [ ] **Sprzątanie**: usunąć `pdf-viewer/` (2.3) i stary CDN po akceptacji.
- [ ] **Rozmiar**: `pdfjs-6/` to ~11 MB. Można przyciąć `locale/`, `cmaps/`,
      `wasm/` do realnie używanych.

## Ryzyka / uwagi techniczne

- 6.5.438 jest poza CVE-2024-4367 (naprawione w 4.2.67); `eval` zostało usunięte,
  a `enableScripting` jest dodatkowo wyłączony.
- 6.x wymaga nowoczesnych przeglądarek (ES modules, WASM, CSS `light-dark()`).
  Przed wdrożeniem trzeba ustalić minimalne wersje wsparcia.
- `viewer.mjs` jest bundle’em — patch `validateFileURL` jest jedyną modyfikacją
  vendorowego kodu. Warto trzymać go jako osobny plik `.patch` w repo.
- Worker i biblioteka muszą mieć identyczną wersję; przy bumpie podmieniać całe
  `pdfjs-6/` z jednego dist.

## Testy wykonane na POC

- [x] PDF cross-origin przez `?url=` renderuje się (14 stron).
- [x] `page-width`, hand tool, polski interfejs.
- [x] Fullscreen w toolbarze widoczny; wpis w Tools działa.
- [x] Brak bookmarka, pobierania, drukowania i edytora adnotacji.
- [x] Brak błędów w konsoli.
- [x] Toolbar nie przepełnia się przy 1000 px.
- [ ] Mobile na realnym urządzeniu.
- [ ] Safari / Firefox / Edge.
