const dict = {
  ar: {
    eyebrow: "ماسح مستنداتك الذكي", headline: "كل أوراقك…<br>بترتيب أسهل.", intro: "حوّل مستنداتك إلى ملفات رقمية واضحة، مباشرة من جهازك.", startScan: "ابدأ المسح", tools: "أدواتك", import: "استيراد صور", importSub: "من جهازك", pdf: "ملف PDF", pdfSub: "طباعة أو حفظ PDF", ocrSub: "استخراج النص", myFiles: "ملفاتي", filesSub: "مستنداتك المحفوظة", recent: "الأخيرة", empty: "ما عندك مستندات بعد", emptySub: "ابدأ بمسح ورقة أو استيراد صورة.", capture: "التقاط", close: "إغلاق", saved: "تمت إضافة الملف", cameraError: "تعذّر تشغيل الكاميرا. تأكد من السماح بالوصول واستخدام HTTPS.", noFiles: "أضف صورة أولاً لإنشاء PDF.", ocrPick: "اختر صورة لاستخراج النص.", ocrLoading: "جارٍ استخراج النص…", ocrDone: "تم استخراج النص. حدده وانسخه.", ocrError: "تعذّر استخراج النص حالياً. جرّب صورة أوضح.", deleted: "تم حذف الملف", delete: "حذف", download: "تنزيل", print: "طباعة / حفظ PDF", closePreview: "إغلاق", storageError: "مساحة التخزين ممتلئة. احذف بعض الملفات وحاول مجدداً.", confirmDelete: "حذف هذا الملف؟", edit: "تحرير", autoEdges: "اكتشاف الحواف", detecting: "جارٍ اكتشاف حدود الورقة…", edgesFailed: "ما كدرت أحدد الورقة بوضوح. جرّب صورة أوضح أو قصّها يدوياً.", edgeReady: "انضبطت حدود الورقة. اضغط حفظ التعديل للاحتفاظ بالنتيجة.", rotate: "تدوير", cropHint: "اسحب بإصبعك أو الماوس لتحديد الجزء المطلوب قصّه.", saveEdit: "حفظ التعديل", cancelEdit: "إلغاء", noSelection: "حدد منطقة للقص أولاً.", edited: "تم حفظ التعديل"
  },
  en: {
    eyebrow: "Your smart document scanner", headline: "All your papers.<br>Simply organized.", intro: "Turn paper documents into clear digital files, right from your device.", startScan: "Start scanning", tools: "Your tools", import: "Import images", importSub: "From your device", pdf: "PDF file", pdfSub: "Print or save as PDF", ocrSub: "Extract text", myFiles: "My files", filesSub: "Your saved documents", recent: "Recent", empty: "No documents yet", emptySub: "Scan a page or import an image to get started.", capture: "Capture", close: "Close", saved: "File added", cameraError: "Could not access camera. Allow permission and use HTTPS.", noFiles: "Add an image first to create a PDF.", ocrPick: "Choose an image to extract text from.", ocrLoading: "Extracting text…", ocrDone: "Text extracted. Select and copy it.", ocrError: "OCR failed. Try a clearer image.", deleted: "File deleted", delete: "Delete", download: "Download", print: "Print / Save PDF", closePreview: "Close", storageError: "Storage is full. Delete some files and try again.", confirmDelete: "Delete this file?", edit: "Edit", autoEdges: "Auto-detect edges", detecting: "Detecting page edges…", edgesFailed: "Could not detect the page clearly. Try a clearer image or crop manually.", edgeReady: "Page corrected. Save changes to keep the result.", rotate: "Rotate", cropHint: "Drag on the image to select the area to crop.", saveEdit: "Save changes", cancelEdit: "Cancel", noSelection: "Select an area to crop first.", edited: "Changes saved"
  }
};

let lang = localStorage.getItem("skoonono-lang") || "ar";
let stream = null;
let sessionPages = [];
let scanMode = "document";
let cameraDetectionTimer = null;
let detectedPageQuad = null;
let cvCameraReady = false;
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
  const query = ($("docSearch")?.value || "").trim().toLocaleLowerCase();
  const sort = $("sortDocs")?.value || "new";
  const visible = docs.map((doc,index)=>({doc,index})).filter(x=>!query || x.doc.name.toLocaleLowerCase().includes(query));
  visible.sort((a,b)=>sort==="name"?a.doc.name.localeCompare(b.doc.name):sort==="old"?a.doc.createdAt-b.doc.createdAt:b.doc.createdAt-a.doc.createdAt);
  visible.forEach(({doc,index}) => {
    const row = document.createElement("article"); row.className = "fileitem";
    const image = document.createElement("img"); image.className = "thumb"; image.src = doc.dataUrl; image.alt = doc.name;
    const info = document.createElement("div"); info.className = "fileinfo";
    const name = document.createElement("b"); name.textContent = doc.name;
    const date = document.createElement("small"); const pageCount=(doc.pages||[doc.dataUrl]).length; date.textContent = new Date(doc.createdAt).toLocaleDateString(lang === "ar" ? "ar-IQ" : "en-US") + " · " + pageCount + (lang==="ar"?" صفحات":" pages");
    info.append(name, date);
    const actions = document.createElement("div"); actions.className = "fileactions";
    const download = document.createElement("a"); download.className = "download"; download.textContent = tr("download"); download.href = doc.dataUrl; download.download = doc.name;
    const edit = document.createElement("button"); edit.className = "download"; edit.textContent = tr("edit"); edit.onclick = () => openEditor(index);
    const remove = document.createElement("button"); remove.className = "remove"; remove.textContent = tr("delete");
    remove.onclick = () => { if (!confirm(tr("confirmDelete"))) return; docs.splice(index, 1); saveDocs(); renderDocs(); toast(tr("deleted")); };
    actions.append(download, edit, remove); row.append(image, info, actions); list.append(row);
  });
}

let editorState = null;
function ensureEditor() {
  if ($("editorPanel")) return;
  const style = document.createElement("style");
  style.textContent = `
    #editorPanel{position:fixed;inset:0;z-index:20;background:#101916eF;display:flex;align-items:center;justify-content:center;padding:16px}
    #editorPanel.hidden{display:none}
    .editorCard{width:min(900px,100%);max-height:94vh;overflow:auto;background:#f5f6f2;border-radius:20px;padding:16px;color:#172c26}
    .editorTop{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}
    .editorTop b{font-size:16px}
    .editorHint{font-size:12px;color:#68766e;margin:0 0 12px}
    #editCanvas{display:block;max-width:100%;max-height:62vh;width:auto;height:auto;margin:auto;background:#dfe5df;border-radius:10px;touch-action:none;cursor:crosshair}
    .editorActions{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;margin-top:14px}
    .editorActions button{border:0;border-radius:11px;padding:10px 15px;font:700 13px Cairo,system-ui;cursor:pointer}
    .editorSave{background:#d5b66b;color:#203a30}.editorCancel,.editorRotate{background:#e5ece7;color:#214638}.editorAuto{background:#123c32;color:#fff}
  `;
  document.head.append(style);
  const panel = document.createElement("section");
  panel.id = "editorPanel"; panel.className = "hidden";
  panel.innerHTML = '<div class="editorCard"><div class="editorTop"><b>تحرير المستند</b><button id="editorClose" class="secondary" type="button">×</button></div><p id="editorHint" class="editorHint"></p><canvas id="editCanvas"></canvas><div class="editorActions"><button id="autoEdges" class="editorAuto" type="button"></button><button id="rotateEdit" class="editorRotate" type="button"></button><button id="cancelEdit" class="editorCancel" type="button"></button><button id="saveEdit" class="editorSave" type="button"></button></div></div>';
  document.body.append(panel);
  $("editorClose").onclick = closeEditor;
  $("cancelEdit").onclick = closeEditor;
  $("rotateEdit").onclick = rotateEditor;
  $("autoEdges").onclick = autoDetectEdges;
  $("saveEdit").onclick = saveEditor;
  const canvas = $("editCanvas");
  canvas.addEventListener("pointerdown", event => {
    if (!editorState) return;
    const p = canvasPoint(event, canvas);
    editorState.start = p; editorState.end = p; canvas.setPointerCapture(event.pointerId); paintEditor();
  });
  canvas.addEventListener("pointermove", event => {
    if (!editorState?.start || !canvas.hasPointerCapture(event.pointerId)) return;
    editorState.end = canvasPoint(event, canvas); paintEditor();
  });
  canvas.addEventListener("pointerup", event => {
    if (!editorState?.start) return;
    editorState.end = canvasPoint(event, canvas); canvas.releasePointerCapture(event.pointerId); paintEditor();
  });
}
function canvasPoint(event, canvas) {
  const r = canvas.getBoundingClientRect();
  return {x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height};
}
function paintEditor() {
  const canvas = $("editCanvas"), ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height); ctx.drawImage(editorState.image,0,0);
  if (editorState.start && editorState.end) {
    const x=Math.min(editorState.start.x,editorState.end.x), y=Math.min(editorState.start.y,editorState.end.y);
    const w=Math.abs(editorState.end.x-editorState.start.x), h=Math.abs(editorState.end.y-editorState.start.y);
    ctx.save(); ctx.fillStyle="#0008";
    ctx.fillRect(0,0,canvas.width,y);
    ctx.fillRect(0,y+h,canvas.width,canvas.height-(y+h));
    ctx.fillRect(0,y,x,h);
    ctx.fillRect(x+w,y,canvas.width-(x+w),h);
    ctx.strokeStyle="#d5b66b"; ctx.lineWidth=Math.max(3,canvas.width/500); ctx.setLineDash([10,6]); ctx.strokeRect(x,y,w,h); ctx.restore();
  }
}
async function openEditor(index) {
  ensureEditor();
  const doc=docs[index], img=new Image();
  img.onload=()=>{
    editorState={index,image:img,start:null,end:null};
    const canvas=$("editCanvas"); canvas.width=img.naturalWidth; canvas.height=img.naturalHeight;
    $("editorHint").textContent=tr("cropHint"); $("autoEdges").textContent=tr("autoEdges"); $("rotateEdit").textContent=tr("rotate");
    $("cancelEdit").textContent=tr("cancelEdit"); $("saveEdit").textContent=tr("saveEdit");
    $("editorPanel").classList.remove("hidden"); paintEditor();
  };
  img.onerror=()=>toast(tr("ocrError")); img.src=doc.dataUrl;
}

let cvPromise = null;
function loadOpenCV() {
  if (window.cv && window.cv.Mat) return Promise.resolve(window.cv);
  if (cvPromise) return cvPromise;
  cvPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://docs.opencv.org/4.10.0/opencv.js";
    script.async = true;
    script.onload = () => {
      if (window.cv && window.cv.Mat) return resolve(window.cv);
      window.cv.onRuntimeInitialized = () => resolve(window.cv);
      setTimeout(() => { if (window.cv && window.cv.Mat) resolve(window.cv); else reject(new Error("OpenCV initialization timeout")); }, 20000);
    };
    script.onerror = reject;
    document.head.append(script);
  });
  return cvPromise;
}
async function autoDetectEdges() {
  if (!editorState) return;
  const button = $("autoEdges");
  button.disabled = true;
  toast(tr("detecting"));
  let src, gray, blurred, edges, contours, hierarchy, approx, transform, warped, srcPts, dstPts;
  try {
    const cv = await loadOpenCV();
    const image = editorState.image;
    const source = document.createElement("canvas");
    source.width = image.naturalWidth; source.height = image.naturalHeight;
    source.getContext("2d").drawImage(image, 0, 0);
    src = cv.imread(source); gray = new cv.Mat(); blurred = new cv.Mat(); edges = new cv.Mat();
    contours = new cv.MatVector(); hierarchy = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(5,5), 0);
    cv.Canny(blurred, edges, 50, 150);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    let best = null, bestArea = 0;
    for (let i=0; i<contours.size(); i++) {
      const contour = contours.get(i), perimeter = cv.arcLength(contour, true), poly = new cv.Mat();
      cv.approxPolyDP(contour, poly, 0.02*perimeter, true);
      const area = Math.abs(cv.contourArea(contour));
      if (poly.rows === 4 && area > bestArea && area > src.cols*src.rows*0.08 && cv.isContourConvex(poly)) {
        if (best) best.delete();
        best = poly; bestArea = area;
      } else poly.delete();
      contour.delete();
    }
    if (!best) throw new Error("no quadrilateral");
    const pts = [];
    for (let i=0; i<4; i++) pts.push({x:best.data32S[i*2],y:best.data32S[i*2+1]});
    best.delete();
    const sum = p => p.x+p.y, diff = p => p.y-p.x;
    const tl = pts.reduce((a,b)=>sum(a)<sum(b)?a:b), br = pts.reduce((a,b)=>sum(a)>sum(b)?a:b);
    const trp = pts.reduce((a,b)=>diff(a)<diff(b)?a:b), bl = pts.reduce((a,b)=>diff(a)>diff(b)?a:b);
    const width = Math.round(Math.max(Math.hypot(br.x-bl.x,br.y-bl.y),Math.hypot(trp.x-tl.x,trp.y-tl.y)));
    const height = Math.round(Math.max(Math.hypot(trp.x-br.x,trp.y-br.y),Math.hypot(bl.x-tl.x,bl.y-tl.y)));
    if (width < 100 || height < 100) throw new Error("small page");
    srcPts = cv.matFromArray(4,1,cv.CV_32FC2,[tl.x,tl.y,trp.x,trp.y,br.x,br.y,bl.x,bl.y]);
    dstPts = cv.matFromArray(4,1,cv.CV_32FC2,[0,0,width-1,0,width-1,height-1,0,height-1]);
    transform = cv.getPerspectiveTransform(srcPts,dstPts);
    warped = new cv.Mat();
    cv.warpPerspective(src,warped,transform,new cv.Size(width,height),cv.INTER_CUBIC,cv.BORDER_REPLICATE);
    const result = document.createElement("canvas"); cv.imshow(result,warped);
    const updated = new Image();
    updated.onload = () => {
      if (!editorState) return;
      editorState.image=updated; editorState.start=null; editorState.end=null;
      const canvas=$("editCanvas"); canvas.width=updated.naturalWidth; canvas.height=updated.naturalHeight; paintEditor();
      toast(tr("edgeReady"));
    };
    updated.src=result.toDataURL("image/jpeg",.95);
  } catch (error) {
    toast(tr("edgesFailed"));
  } finally {
    [src,gray,blurred,edges,contours,hierarchy,srcPts,dstPts,transform,warped].forEach(m=>{if(m)m.delete();});
    button.disabled = false;
  }
}

function rotateEditor() {
  if(!editorState)return;
  const old=editorState.image, c=document.createElement("canvas"), ctx=c.getContext("2d");
  c.width=old.naturalHeight; c.height=old.naturalWidth; ctx.translate(c.width/2,c.height/2); ctx.rotate(Math.PI/2);
  ctx.drawImage(old,-old.naturalWidth/2,-old.naturalHeight/2);
  const img=new Image(); img.onload=()=>{editorState.image=img;editorState.start=null;editorState.end=null;const cv=$("editCanvas");cv.width=img.naturalWidth;cv.height=img.naturalHeight;paintEditor();}; img.src=c.toDataURL("image/jpeg",.94);
}
function saveEditor() {
  if(!editorState)return;
  const {index,image,start,end}=editorState;
  const x=start&&end?Math.max(0,Math.floor(Math.min(start.x,end.x))):0;
  const y=start&&end?Math.max(0,Math.floor(Math.min(start.y,end.y))):0;
  const w=start&&end?Math.min(image.naturalWidth-x,Math.floor(Math.abs(end.x-start.x))):image.naturalWidth;
  const h=start&&end?Math.min(image.naturalHeight-y,Math.floor(Math.abs(end.y-start.y))):image.naturalHeight;
  if(start&&end&&(w<20||h<20))return toast(tr("noSelection"));
  const out=document.createElement("canvas");out.width=w;out.height=h;
  out.getContext("2d").drawImage(image,x,y,w,h,0,0,w,h);
  docs[index].dataUrl=out.toDataURL("image/jpeg",.94);
  if (docs[index].pages?.length) docs[index].pages[0]=docs[index].dataUrl;
  if(saveDocs()){renderDocs();closeEditor();toast(tr("edited"));}
}
function closeEditor(){ $("editorPanel")?.classList.add("hidden"); editorState=null; }

function fileToDataUrl(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); }); }
async function addFiles(files) {
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    const dataUrl = await fileToDataUrl(file);
    docs.unshift({ name: file.name || `Skoonono-${Date.now()}.jpg`, dataUrl, pages:[dataUrl], createdAt: Date.now() });
  }
  if (saveDocs()) { renderDocs(); if (files.length) toast(tr("saved")); }
}
async function createPdf() {
  if (!docs.length) return toast(tr("noFiles"));
  const win = window.open("", "_blank");
  if (!win) return toast("Please allow pop-ups");
  win.document.write(`<title>Skoonono PDF</title><style>body{margin:0;background:#eee}img{display:block;width:100%;max-height:98vh;object-fit:contain;page-break-after:always}@media print{body{background:#fff}img{page-break-after:always}}</style>${docs.flatMap(d => (d.pages || [d.dataUrl]).map((page,i) => `<img src="${page}" alt="${d.name} - ${i+1}">`)).join("")}`);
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

function orderQuad(points) {
  const sum=p=>p.x+p.y, diff=p=>p.y-p.x;
  return [points.reduce((a,b)=>sum(a)<sum(b)?a:b),points.reduce((a,b)=>diff(a)<diff(b)?a:b),points.reduce((a,b)=>sum(a)>sum(b)?a:b),points.reduce((a,b)=>diff(a)>diff(b)?a:b)];
}
function findDocumentQuad(cv,imageMat) {
  let gray,blur,edges,kernel,contours,hierarchy,best=null,bestArea=0;
  try {
    gray=new cv.Mat();blur=new cv.Mat();edges=new cv.Mat();contours=new cv.MatVector();hierarchy=new cv.Mat();
    cv.cvtColor(imageMat,gray,cv.COLOR_RGBA2GRAY);cv.GaussianBlur(gray,blur,new cv.Size(5,5),0);cv.Canny(blur,edges,45,135);
    kernel=cv.Mat.ones(3,3,cv.CV_8U);cv.dilate(edges,edges,kernel);cv.findContours(edges,contours,hierarchy,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
    for(let i=0;i<contours.size();i++){
      const contour=contours.get(i),perimeter=cv.arcLength(contour,true),poly=new cv.Mat();cv.approxPolyDP(contour,poly,.018*perimeter,true);
      const area=Math.abs(cv.contourArea(contour));
      if(poly.rows===4&&area>imageMat.cols*imageMat.rows*.055&&area>bestArea&&cv.isContourConvex(poly)){if(best)best.delete();best=poly;bestArea=area;}else poly.delete();
      contour.delete();
    }
    if(!best)return null;
    const pts=[];for(let i=0;i<4;i++)pts.push({x:best.data32S[i*2],y:best.data32S[i*2+1]});
    return orderQuad(pts);
  }finally{[gray,blur,edges,kernel,contours,hierarchy,best].forEach(m=>{if(m)m.delete();});}
}
function setCameraStatus(message,ready=false){$("scanStatusText").textContent=message;$("scanDot").classList.toggle("ready",ready);}
async function startLiveDetection(){
  setCameraStatus("جارٍ تحميل محرك كشف الحواف…");
  try{
    const cv=await loadOpenCV();cvCameraReady=true;setCameraStatus("حرّك الورقة داخل الإطار",false);
    const video=$("video"),work=document.createElement("canvas"),ctx=work.getContext("2d",{willReadFrequently:true});let busy=false;
    cameraDetectionTimer=setInterval(()=>{
      if(busy||!stream||video.readyState<2||!video.videoWidth)return;busy=true;
      try{
        const scale=Math.min(1,640/video.videoWidth);work.width=Math.round(video.videoWidth*scale);work.height=Math.round(video.videoHeight*scale);
        ctx.drawImage(video,0,0,work.width,work.height);const mat=cv.imread(work);
        try{
          detectedPageQuad=findDocumentQuad(cv,mat);
          if(detectedPageQuad){$("edgePolygon").setAttribute("points",detectedPageQuad.map(p=>(p.x*video.videoWidth/work.width)+","+(p.y*video.videoHeight/work.height)).join(" "));setCameraStatus("تم تحديد حدود الورقة — ثبّت الجهاز",true);$("edgeHint").textContent="الورقة واضحة — جاهز للمسح";}
          else{$("edgePolygon").setAttribute("points","");setCameraStatus("قرّب الورقة وحسّن الإضاءة",false);$("edgeHint").textContent="ابحث عن حواف الورقة";}
        }finally{mat.delete();}
      }catch(e){console.warn("Live edge detection:",e);}busy=false;
    },360);
  }catch(error){cvCameraReady=false;setCameraStatus("تعذّر تحميل كشف الحواف — تحقق من الإنترنت",false);$("edgeHint").textContent="المعاينة تعمل، لكن الكشف التلقائي غير متاح";}
}
$("scan").addEventListener("click",async()=>{
  const scanButton=$("scan");scanButton.disabled=true;
  try{
    if(!navigator.mediaDevices?.getUserMedia){$("picker").setAttribute("capture","environment");$("picker").click();toast(tr("cameraError"));return;}
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}});
    sessionPages=[];detectedPageQuad=null;$("cameraPageCount").textContent=lang==="ar"?"0 صفحات":"0 pages";
    const video=$("video");video.srcObject=stream;$("cameraPanel").classList.remove("hidden");document.body.classList.add("scanning");await video.play();$("edgeOverlay").setAttribute("viewBox","0 0 "+video.videoWidth+" "+video.videoHeight);startLiveDetection();
  }catch(error){console.error("Skoonono camera error:",error);toast(tr("cameraError"));if(error&&(error.name==="NotFoundError"||error.name==="OverconstrainedError")){$("picker").setAttribute("capture","environment");$("picker").click();}}
  finally{scanButton.disabled=false;}
});
function stopCamera(){
  if(cameraDetectionTimer){clearInterval(cameraDetectionTimer);cameraDetectionTimer=null;}
  if(stream)stream.getTracks().forEach(track=>track.stop());stream=null;detectedPageQuad=null;cvCameraReady=false;
  $("edgePolygon").setAttribute("points","");$("cameraPanel").classList.add("hidden");document.body.classList.remove("scanning");
}
function finishCamera(){
  if(sessionPages.length){const name="Skoonono-"+new Date().toISOString().slice(0,10)+".jpg";docs.unshift({name,dataUrl:sessionPages[0],pages:[...sessionPages],pageCount:sessionPages.length,createdAt:Date.now()});if(saveDocs()){renderDocs();toast(lang==="ar"?"تم حفظ المستند متعدد الصفحات":"Multi-page document saved");}}
  sessionPages=[];stopCamera();
}
$("finishCamera").onclick=finishCamera;
$("closeCamera").onclick=()=>{if(sessionPages.length&&!confirm(lang==="ar"?"تريد إغلاق الكاميرا وإلغاء الصفحات الملتقطة؟":"Close camera and discard captured pages?"))return;sessionPages=[];stopCamera();};
document.querySelectorAll(".modeBtn").forEach(button=>button.addEventListener("click",()=>{scanMode=button.dataset.mode;document.querySelectorAll(".modeBtn").forEach(item=>item.classList.toggle("active",item===button));$("edgeHint").textContent=scanMode==="id"?"ضع بطاقة الهوية كاملة داخل الإطار":scanMode==="book"?"وجّه الكاميرا إلى صفحة واحدة من الكتاب":"وجّه الكاميرا نحو الورقة";}));
async function processCapturedFrame(video,quad){
  const full=document.createElement("canvas");full.width=video.videoWidth;full.height=video.videoHeight;full.getContext("2d").drawImage(video,0,0);
  if(!quad||!cvCameraReady)return full.toDataURL("image/jpeg",.94);
  const cv=await loadOpenCV(),src=cv.imread(full);let srcPts,dstPts,matrix,warped;
  try{
    const scale=Math.min(1,640/video.videoWidth),scaledWidth=Math.round(video.videoWidth*scale),scaledHeight=Math.round(video.videoHeight*scale);
    const points=quad.map(p=>({x:p.x*video.videoWidth/scaledWidth,y:p.y*video.videoHeight/scaledHeight}));const [tl,trp,br,bl]=points;
    let width=Math.round(Math.max(Math.hypot(br.x-bl.x,br.y-bl.y),Math.hypot(trp.x-tl.x,trp.y-tl.y)));
    let height=Math.round(Math.max(Math.hypot(trp.x-br.x,trp.y-br.y),Math.hypot(bl.x-tl.x,bl.y-tl.y)));
    if(scanMode==="id"){const ratio=1.586;if(width/height>ratio)height=Math.round(width/ratio);else width=Math.round(height*ratio);}
    width=Math.max(200,Math.min(width,3000));height=Math.max(200,Math.min(height,4000));
    srcPts=cv.matFromArray(4,1,cv.CV_32FC2,[tl.x,tl.y,trp.x,trp.y,br.x,br.y,bl.x,bl.y]);dstPts=cv.matFromArray(4,1,cv.CV_32FC2,[0,0,width-1,0,width-1,height-1,0,height-1]);
    matrix=cv.getPerspectiveTransform(srcPts,dstPts);warped=new cv.Mat();cv.warpPerspective(src,warped,matrix,new cv.Size(width,height),cv.INTER_CUBIC,cv.BORDER_REPLICATE);
    const out=document.createElement("canvas");cv.imshow(out,warped);return out.toDataURL("image/jpeg",.95);
  }finally{[src,srcPts,dstPts,matrix,warped].forEach(m=>{if(m)m.delete();});}
}
$("capture").onclick=async()=>{
  const video=$("video");if(!video.videoWidth)return;const button=$("capture");button.disabled=true;
  try{
    const quad=detectedPageQuad?detectedPageQuad.map(p=>({...p})):null;const dataUrl=await processCapturedFrame(video,quad);sessionPages.push(dataUrl);
    $("cameraPageCount").textContent=lang==="ar"?sessionPages.length+" صفحات":sessionPages.length+" pages";
    toast(quad?"تم تصحيح حدود الورقة وإضافة الصفحة":"تم التقاط الصورة — لم تُكتشف الحواف، ستحتاج إلى قصّها يدوياً");
  }catch(error){console.error(error);toast("تعذّرت معالجة الصورة، حاول مرة ثانية");}finally{button.disabled=false;}
};
if ("serviceWorker" in navigator && location.protocol !== "file:") addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
renderLang();

function showSection(target){
  const home=target==="home";
  $("homeHero").classList.toggle("hidden",!home);
  $("homeTools").classList.toggle("hidden",!home);
  $("libraryPanel").classList.toggle("hidden",target!=="library");
  $("toolsPanel").classList.toggle("hidden",target!=="tools");
  $("settingsPanel").classList.toggle("hidden",target!=="settings");
  document.querySelectorAll(".navItem").forEach(btn=>btn.classList.toggle("active",btn.dataset.target===target));
  if(target==="library")renderDocs();
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".navItem,[data-target]").forEach(btn=>btn.addEventListener("click",()=>showSection(btn.dataset.target)));
$("homeBrand").onclick=e=>{e.preventDefault();showSection("home");};
$("docSearch").addEventListener("input",renderDocs);
$("sortDocs").addEventListener("change",renderDocs);
$("searchGo").onclick=()=>showSection("library");
$("toolsScan").onclick=()=>$("scan").click();
$("toolsImport").onclick=()=>$("picker").click();
$("toolsPdf").onclick=()=>createPdf();
$("toolsOcr").onclick=()=>runOcr();
$("settingsLang").onclick=()=>$("lang").click();
$("clearAll").onclick=()=>{if(confirm(lang==="ar"?"متأكد تريد حذف كل المستندات نهائياً؟":"Delete all documents permanently?")){docs=[];saveDocs();renderDocs();toast(lang==="ar"?"تم حذف الملفات":"Files deleted");}};
