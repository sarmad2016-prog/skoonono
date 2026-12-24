const dict = {
  ar: {
    eyebrow: "ماسح مستنداتك الذكي", headline: "كل أوراقك…<br>بترتيب أسهل.", intro: "حوّل مستنداتك إلى ملفات رقمية واضحة، مباشرة من جهازك.", startScan: "ابدأ المسح", tools: "أدواتك", import: "استيراد صور", importSub: "من جهازك", pdf: "ملف PDF", pdfSub: "طباعة أو حفظ PDF", ocrSub: "استخراج النص", myFiles: "ملفاتي", filesSub: "مستنداتك المحفوظة", recent: "الأخيرة", empty: "ما عندك مستندات بعد", emptySub: "ابدأ بمسح ورقة أو استيراد صورة.", capture: "التقاط", close: "إغلاق", saved: "تمت إضافة الملف", cameraError: "تعذّر تشغيل الكاميرا. تأكد من السماح بالوصول واستخدام HTTPS.", noFiles: "أضف صورة أولاً لإنشاء PDF.", ocrPick: "اختر صورة لاستخراج النص.", ocrLoading: "جارٍ استخراج النص…", ocrDone: "تم استخراج النص. حدده وانسخه.", ocrError: "تعذّر استخراج النص حالياً. جرّب صورة أوضح.", deleted: "تم حذف الملف", delete: "حذف", download: "تنزيل", print: "طباعة / حفظ PDF", closePreview: "إغلاق", storageError: "مساحة التخزين ممتلئة. احذف بعض الملفات وحاول مجدداً.", confirmDelete: "حذف هذا الملف؟"
  },
  en: {
    eyebrow: "Your smart document scanner", headline: "All your papers.<br>Simply organized.", intro: "Turn paper documents into clear digital files, right from your device.", startScan: "Start scanning", tools: "Your tools", import: "Import images", importSub: "From your device", pdf: "PDF file", pdfSub: "Print or save as PDF", ocrSub: "Extract text", myFiles: "My files", filesSub: "Your saved documents", recent: "Recent", empty: "No documents yet", emptySub: "Scan a page or import an image to get started.", capture: "Capture", close: "Close", saved: "File added", cameraError: "Could not access camera. Allow permission and use HTTPS.", noFiles: "Add an image first to create a PDF.", ocrPick: "Choose an image to extract text from.", ocrLoading: "Extracting text…", ocrDone: "Text extracted. Select and copy it.", ocrError: "OCR failed. Try a clearer image.", deleted: "File deleted", delete: "Delete", download: "Download", print: "Print / Save PDF", closePreview: "Close", storageError: "Storage is full. Delete some files and try again.", confirmDelete: "Delete this file?"
  }
};

let lang = localStorage.getItem("skoonono-lang") || "ar";
let stream = null;
let docs = loadDocs();
const $ = id => document.getElementById(id);
const tr = key => dict[lang][key] || key;

function loadDocs() {
  try { return JSON.parse(localStorage.getItem("skoonono-docs") || "[]"); } catch { return []; }
}
function saveDocs() {
  try { localStorage.setItem("skoonono-docs", JSON.stringify(docs)); return true; }
  catch { toast(tr("storageError")); return false; }
}
function toast(message) {
  const node = $("toast"); node.textContent = message; node.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove("show"), 2600);
}
function renderLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(node => node.innerHTML = tr(node.dataset.i18n));
  $("lang").textContent = lang === "ar" ? "EN" : "عربي";
  renderDocs();
}
function renderDocs() {
  $("count").textContent = docs.length;
  $("empty").classList.toggle("hidden", docs.length > 0);
  const list = $("items"); list.innerHTML = "";
  docs.forEach((doc, index) => {
    const row = document.createElement("article"); row.className = "fileitem";
    const image = document.createElement("img"); image.className = "thumb"; image.src = doc.dataUrl; image.alt = doc.name;
    const info = document.createElement("div"); info.className = "fileinfo";
    const name = document.createElement("b"); name.textContent = doc.name;
    const date = document.createElement("small"); date.textContent = new Date(doc.createdAt).toLocaleDateString(lang === "ar" ? "ar-IQ" : "en-US");
    info.append(name, date);
    const actions = document.createElement("div"); actions.className = "fileactions";
    const download = document.createElement("a"); download.className = "download"; download.textContent = tr("download"); download.href = doc.dataUrl; download.download = doc.name;
    const remove = document.createElement("button"); remove.className = "remove"; remove.textContent = tr("delete");
    remove.onclick = () => { if (!confirm(tr("confirmDelete"))) return; docs.splice(index, 1); saveDocs(); renderDocs(); toast(tr("deleted")); };
    actions.append(download, remove); row.append(image, info, actions); list.append(row);
  });
}
function fileToDataUrl(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); }); }
async function addFiles(files) {
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    docs.unshift({ name: file.name || `Skoonono-${Date.now()}.jpg`, dataUrl: await fileToDataUrl(file), createdAt: Date.now() });
  }
  if (saveDocs()) { renderDocs(); if (files.length) toast(tr("saved")); }
}
async function createPdf() {
  if (!docs.length) return toast(tr("noFiles"));
  const win = window.open("", "_blank");
  if (!win) return toast("Please allow pop-ups");
  win.document.write(`<title>Skoonono PDF</title><style>body{margin:0;background:#eee}img{display:block;width:100%;max-height:98vh;object-fit:contain;page-break-after:always}@media print{body{background:#fff}img{page-break-after:always}}</style>${docs.map(d => `<img src="${d.dataUrl}" alt="${d.name}">`).join("")}`);
  win.document.close(); win.focus(); setTimeout(() => win.print(), 400);
}
async function runOcr() {
  if (!docs.length) return toast(tr("ocrPick"));
  toast(tr("ocrLoading"));
  try {
    if (!window.Tesseract) await new Promise((resolve, reject) => { const script = document.createElement("script"); script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"; script.onload = resolve; script.onerror = reject; document.head.append(script); });
    const result = await Tesseract.recognize(docs[0].dataUrl, "ara+eng");
    showText(result.data.text || tr("ocrError"));
    toast(tr("ocrDone"));
  } catch { toast(tr("ocrError")); }
}
function showText(text) {
  const win = window.open("", "_blank"); if (!win) return;
  win.document.write(`<title>Skoonono OCR</title><style>body{font:18px system-ui;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.8}textarea{width:100%;min-height:70vh;font:inherit;padding:15px;box-sizing:border-box}</style><h2>Skoonono OCR</h2><textarea autofocus></textarea>`);
  win.document.close(); win.document.querySelector("textarea").value = text;
}
$("lang").onclick = () => { lang = lang === "ar" ? "en" : "ar"; localStorage.setItem("skoonono-lang", lang); renderLang(); };
$("import").onclick = () => $("picker").click();
$("picker").onchange = event => { addFiles([...event.target.files]); event.target.value = ""; };
$("files").onclick = () => $("items").scrollIntoView({ behavior: "smooth" });
$("pdf").onclick = createPdf;
$("ocr").onclick = runOcr;
$("scan").onclick = async () => { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); $("video").srcObject = stream; $("cameraPanel").classList.remove("hidden"); $("cameraPanel").scrollIntoView({ behavior: "smooth" }); } catch { toast(tr("cameraError")); } };
function stopCamera() { if (stream) stream.getTracks().forEach(track => track.stop()); stream = null; $("cameraPanel").classList.add("hidden"); }
$("closeCamera").onclick = stopCamera;
$("capture").onclick = () => { const video = $("video"), canvas = $("canvas"); if (!video.videoWidth) return; canvas.width = video.videoWidth; canvas.height = video.videoHeight; canvas.getContext("2d").drawImage(video, 0, 0); canvas.toBlob(async blob => { const dataUrl = await fileToDataUrl(blob); const name = `Skoonono-${new Date().toISOString().slice(0, 10)}.jpg`; docs.unshift({ name, dataUrl, createdAt: Date.now() }); saveDocs(); renderDocs(); toast(tr("saved")); stopCamera(); }, "image/jpeg", .92); };
if ("serviceWorker" in navigator && location.protocol !== "file:") addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
renderLang();