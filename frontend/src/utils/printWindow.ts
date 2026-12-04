const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** All CSS the app currently uses, so the copied markup looks the same in the new tab. */
function collectCss() {
  return [...document.styleSheets]
    .map((sheet) => {
      try {
        return [...sheet.cssRules].map((r) => r.cssText).join("\n");
      } catch {
        // Cross-origin sheets can't be read; link them instead.
        return sheet.href ? `@import url("${sheet.href}");` : "";
      }
    })
    .join("\n");
}

/**
 * Opens `element` on its own page in a new tab (A4 preview) and starts printing there.
 * Falls back to printing the current page if the browser blocks the new tab.
 */
export function printInNewTab(element: HTMLElement, title: string) {
  const html = `<!doctype html>
<html lang="lo">
<head>
<meta charset="utf-8">
<base href="${location.origin}/">
<title>${escapeHtml(title)}</title>
<style>${collectCss().replace(/<\/style/gi, "<\\/style")}</style>
<style>
  body { margin: 0; background: #e5e7eb; }
  #receipt-root { display: flex; justify-content: center; padding: 24px 0; }
  @media screen {
    #receipt-print { width: 210mm; max-width: none; min-height: 297mm; box-shadow: 0 2px 10px rgb(0 0 0 / 0.15); }
  }
  @media print {
    #receipt-root { display: block; padding: 0; }
  }
</style>
</head>
<body>
<div id="receipt-root">${element.outerHTML}</div>
<script>
  Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    ...Array.from(document.images).map((img) =>
      img.complete ? null : new Promise((done) => { img.onload = img.onerror = done; })
    ),
  ]).then(() => setTimeout(() => window.print(), 150));
</script>
</body>
</html>`;

  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const tab = window.open(url, "_blank");

  if (!tab) {
    URL.revokeObjectURL(url);
    window.print();
    return;
  }

  // Keep the page alive long enough for the new tab to load it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
