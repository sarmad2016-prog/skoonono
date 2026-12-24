# Skoonono | سكونونو

Skoonono is a bilingual Arabic/English document-scanner PWA that runs entirely in the browser.

## Included features

- Capture documents from the device camera when served over HTTPS or localhost.
- Import one or more images from the device.
- Persist documents locally in the browser using `localStorage`, with thumbnails, dates, downloads, and deletion.
- Print all saved pages or choose **Save to PDF** from the browser print dialog.
- Optional OCR for the most recent document using Tesseract.js (`ara+eng`) when internet access is available.
- Arabic/English interface switching and right-to-left layout support.
- Installable offline shell through a service worker and web manifest.

## Run locally

Open the project through a local web server. Camera access requires HTTPS or localhost:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## GitHub Pages

Repository Settings → Pages → Deploy from a branch → `main` → `/ (root)`. The included GitHub Actions workflow also deploys the site after pushes to `main`.

OCR loads Tesseract.js from jsDelivr on first use. Image files themselves remain in the browser and are not uploaded by the app.

This is an independent project and does not modify `s.scaner` or `my-programs`.
