/* Customizations for the skyier PDF viewer (pdf.js 6.x POC).
 *
 * This replaces the old patched web/viewer.js from pdf.js 2.3. Keep it
 * dependency-free: the stock viewer dispatches `webviewerloaded` right before
 * `PDFViewerApplication.run()`, which is the last safe moment to change
 * AppOptions.
 */
(function () {
  'use strict';

  var ASSETS = 'pdfjs-6/';

  function queryParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (ex) {
      return null;
    }
  }

  document.addEventListener('webviewerloaded', function () {
    var AppOptions = window.PDFViewerApplicationOptions;
    if (!AppOptions) {
      return;
    }

    // Vendored pdf.js assets (the stock defaults assume viewer.html lives in
    // pdfjs-6/web/, while our entry page is at the repository root).
    AppOptions.set('workerSrc', ASSETS + 'build/pdf.worker.mjs');
    AppOptions.set('sandboxBundleSrc', ASSETS + 'build/pdf.sandbox.mjs');
    AppOptions.set('rendererSrc', ASSETS + 'build/pdf.renderer.mjs');
    AppOptions.set('cMapUrl', ASSETS + 'web/cmaps/');
    AppOptions.set('standardFontDataUrl', ASSETS + 'web/standard_fonts/');
    AppOptions.set('wasmUrl', ASSETS + 'web/wasm/');
    AppOptions.set('iccUrl', ASSETS + 'web/iccs/');
    AppOptions.set('imageResourcesPath', ASSETS + 'web/images/');

    // Product decisions carried over from the 2.3 viewer.
    AppOptions.set('localeProperties', { lang: 'pl' });
    AppOptions.set('defaultZoomValue', 'page-width');
    AppOptions.set('cursorToolOnLoad', 1); // 1 = Hand Tool
    AppOptions.set('supportsDownloading', false);
    AppOptions.set('supportsPrinting', false);
    // The legacy viewer disabled eval (CVE-2024-4367 mitigation). 6.x no
    // longer evals, but scripting of PDFs is still unnecessary here.
    AppOptions.set('enableScripting', false);
    // The 2.3 viewer had no annotation editing UI. -1 = DISABLE.
    AppOptions.set('annotationEditorMode', -1);

    // Legacy integration opens PDFs with ?url=<absolute URL>.
    var pdfUrl = queryParam('url') || queryParam('file');
    if (pdfUrl) {
      AppOptions.set('defaultUrl', pdfUrl);
    }
  });

  // In pdf.js 6.x Presentation Mode only lives in the Tools menu. Mirror the
  // old viewer by also exposing it as a first-class toolbar button.
  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('presentationModeMain');
    if (!button) {
      return;
    }
    button.addEventListener('click', function () {
      window.PDFViewerApplication?.requestPresentationMode();
    });
  });
})();
