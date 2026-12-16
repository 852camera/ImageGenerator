'use strict';
const byId = id => document.getElementById(id);
const form = byId('editor');
const canvas = byId('canvas');
const input = byId('photo');
const photoStatus = byId('photo-status');
const fields = ['eventName','camera','lens','venue','seating','optionalText'];
const sizeLimit = 9000000;
let logo = null, logoSequence = 0, source = null, filename = '', job = null, previewFrame = 0, loadSequence = 0;
const motionSeconds = 5;
let positions = {}, lastScene = null, activeLayer = 'text', drag = null;
let seatMap = null, mapUrl = null, mapSequence = 0, pin = null;

function settings() {
  const values = Object.fromEntries(new FormData(form));
  return validateSettings({...COBALT_PRESET, ...values, fontScale:Number(values.textSize)/100, imageFormat:values.background==='transparent'?'image/png':values.imageFormat, bottom:values.ratio==='reel'?1.8:4, brandText:'', fit:'contain', logoEnabled:true, logoSize:Number(values.logoSize), mapSize:Number(values.mapSize), positions, mapEnabled:Boolean(seatMap), pin,
    overlaySeconds:motionSeconds, overlayFadeSeconds:1.2, overlayFps:30});
}
function output(s) {
  return getOutputSize(s,source);
}
function hasText(s) {
  return fields.some(key => s[key].trim());
}
function message(value='', error=false) {
  byId('status').textContent = value;
  byId('status').classList.toggle('error',error);
}
function draw(progress=1) {
  const s=settings(), size=output(s), content=hasText(s) || Boolean(logo || seatMap);
  const format=form.elements.imageFormat;
  if (s.background==='transparent') format.value='image/png';
  format.disabled=s.background==='transparent';
  const scale=Math.min(1,680/Math.max(size.w,size.h));
  const previewSize={w:Math.max(1,Math.round(size.w*scale)),h:Math.max(1,Math.round(size.h*scale))};
  byId('artboard').style.aspectRatio = size.w + ' / ' + size.h;
  byId('artboard').style.setProperty('--art-ratio', String(size.w/size.h));
  byId('dimensions').textContent = size.w+' × '+size.h+' px';
  byId('empty').hidden=Boolean(source || content || logo);
  byId('save-photo').disabled=!source || Boolean(job);
  byId('save-mov').disabled=!content || Boolean(job);
  byId('play').disabled=!content || Boolean(job);
  lastScene=renderScene(canvas,s,source,{logo,map:seatMap}, {size:previewSize,overlayOnly:!source,cobaltProgress:progress});
  byId('map-size-value').textContent=s.mapSize+'%';
  byId('logo-size-value').textContent=s.logoSize+'%';
  byId('text-size-value').textContent=Math.round(s.fontScale*100)+'%';
  byId('safe-guide').hidden=s.ratio!=='reel'||!byId('show-safe').checked;
  byId('show-safe').disabled=s.ratio!=='reel';
  byId('save-brand').hidden=s.ratio!=='reel';
  const box=layerBox(activeLayer), selection=byId('selection-box');
  selection.hidden=!box||progress<1;
  if(box) Object.assign(selection.style,{left:100*box.x/previewSize.w+'%',top:100*box.y/previewSize.h+'%',width:100*box.w/previewSize.w+'%',height:100*box.h/previewSize.h+'%'});
}
function stopPreview() {
  cancelAnimationFrame(previewFrame);
  previewFrame=0;
  byId('play').textContent='▷ 預覽動畫';
  draw();
}
async function decodeNativePhoto(file) {
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function loadPhoto(file) {
  if (!file) return;
  const sequence=++loadSequence;
  let isHeic=/\.hei[cf]$/i.test(file.name) || /^image\/hei[cf](?:-sequence)?$/i.test(file.type);
  photoStatus.classList.remove('error');
  photoStatus.textContent='讀取相片中...';
  try {
    let image;
    try {
      image=await decodeNativePhoto(file);
    } catch (error) {
      if (sequence!==loadSequence) return;
      const decoder=globalThis.HeicTo;
      isHeic=isHeic || (decoder && await decoder.isHeic(file));
      if (sequence!==loadSequence) return;
      if (!isHeic || !decoder) throw error;
      image=await decoder({blob:file,type:'bitmap'});
    }
    if (sequence!==loadSequence) {
      image.close?.();
      return;
    }
    source=image;
    filename=cleanName(file.name);
    byId('file-name').textContent=file.name;
    byId('pick-label').textContent='更換相片';
    photoStatus.textContent='';
    stopPreview();
  } catch {
    if (sequence!==loadSequence) return;
    photoStatus.classList.add('error');
    photoStatus.textContent=isHeic
      ? '開唔到呢張 HEIC／HEIF 相。請試另一張相，或者用 JPG、PNG 或 WebP。'
      : '開唔到呢張相。請試 JPG、PNG 或 WebP。';
  }
}
const companyLogo=new Image();
companyLogo.dataset.brand='852CAMERA';
companyLogo.onload=()=>{
  if(logoSequence) return;
  logo=companyLogo;
  byId('logo-name').textContent='852CAMERA';
  byId('clear-logo').hidden=false;
  draw();
};
companyLogo.src='../logo.jpg';
const logoInput=byId('logo-file');
byId('pick-logo').onclick=()=>logoInput.click();
byId('clear-logo').onclick=()=>{
  ++logoSequence;
  logo=null;
  byId('clear-logo').hidden=true;
  byId('logo-name').textContent='';
  stopPreview();
};
logoInput.onchange=async()=>{
  const file=logoInput.files[0];
  logoInput.value='';
  if(!file) return;
  const sequence=++logoSequence;
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    if(sequence!==logoSequence) return;
    logo=image;
    byId('logo-name').textContent=file.name;
    byId('clear-logo').hidden=false;
    message();
    stopPreview();
  } catch {
    if(sequence===logoSequence) message('開唔到呢個圖示。請試用 PNG 或 JPG。',true);
  } finally {
    URL.revokeObjectURL(url);
  }
};
const mapInput=byId('map-file');
const mapPicker=byId('map-picker');
const mapImage=byId('map-image');
const pinMarker=byId('pin-marker');

function setPin(point) {
  pin=point;
  pinMarker.hidden=!pin;
  byId('clear-pin').disabled=!pin;
  if (pin) {
    pinMarker.style.left=100*pin.x+'%';
    pinMarker.style.top=100*pin.y+'%';
  }
  byId('pin-status').textContent=pin?'已標記座位位置。':'未有圖針。';
  stopPreview();
}

byId('pick-map').onclick=()=>mapInput.click();
byId('clear-map').onclick=()=>{
  ++mapSequence;
  seatMap=null;
  mapImage.removeAttribute('src');
  URL.revokeObjectURL(mapUrl);
  mapUrl=null;
  byId('map-controls').hidden=true;
  byId('clear-map').hidden=true;
  byId('pick-map').textContent='上載座位圖';
  setPin(null);
};
mapInput.onchange=async()=>{
  const file=mapInput.files[0];
  mapInput.value='';
  if(!file) return;
  const sequence=++mapSequence;
  const url=URL.createObjectURL(file);
  let retained=false;
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    if(sequence!==mapSequence) return;
    URL.revokeObjectURL(mapUrl);
    mapUrl=url;
    retained=true;
    seatMap=image;
    mapImage.src=url;
    byId('map-controls').hidden=false;
    byId('clear-map').hidden=false;
    byId('pick-map').textContent='更換座位圖';
    message();
    setPin(null);
  } catch {
    if(sequence===mapSequence) message('開唔到座位圖。請試用 PNG 或 JPG。',true);
  } finally {
    if(!retained) URL.revokeObjectURL(url);
  }
};
mapPicker.onclick=event=>{
  const box=mapImage.getBoundingClientRect();
  setPin(event.detail ? {
    x:clamp((event.clientX-box.left)/box.width,0,1),
    y:clamp((event.clientY-box.top)/box.height,0,1)
  } : pin || {x:.5,y:.5});
};
mapPicker.onkeydown=event=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!delta) return;
  event.preventDefault();
  const current=pin || {x:.5,y:.5};
  const step=event.shiftKey?.05:.01;
  setPin({x:clamp(current.x+delta[0]*step,0,1),y:clamp(current.y+delta[1]*step,0,1)});
};
byId('clear-pin').onclick=()=>setPin(null);
byId('pick').onclick=()=>input.click();
byId('pick-preview').onclick=()=>input.click();
input.onchange=()=>{loadPhoto(input.files[0]);input.value='';};
const drop=byId('drop');
for (const name of ['dragenter','dragover']) drop.addEventListener(name,e=>{e.preventDefault();drop.classList.add('drag');});
for (const name of ['dragleave','drop']) drop.addEventListener(name,e=>{e.preventDefault();drop.classList.remove('drag');});
drop.addEventListener('drop',e=>loadPhoto(e.dataTransfer.files[0]));
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',event=>{
  if(event.target.name==='bannerStyle') positions={};
  if(event.target.name==='mapPosition') {delete positions.map;}
  if(event.target.name==='logoPosition') delete positions.logo;
  stopPreview();
});
byId('play').onclick=()=>{
  if(previewFrame) return stopPreview();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return draw();
  const started=performance.now(), s=settings();
  byId('play').textContent='停止預覽';
  const tick=now=>{
    const elapsed=(now-started)/1000;
    if(elapsed>=s.overlaySeconds+reelFooterSeconds(s)) {previewFrame=0;byId('play').textContent='▷ 預覽動畫';draw(0);return;}
    draw(overlayAnimationProgress(elapsed,s));
    previewFrame=requestAnimationFrame(tick);
  };
  previewFrame=requestAnimationFrame(tick);
};
async function exportFile(animated) {
  if (job) return;
  const s=settings(), size=output(s);
  if (size.tooLarge || animated && size.w*size.h>sizeLimit) {
    message('畫面太大，請揀 9:16 或 4:5 再試。',true);return;
  }
  stopPreview();
  const state={cancelled:false};
  const exportSource=source, assets={logo,map:seatMap};
  job=state;
  byId('job').hidden=!animated;
  const progress=byId('job').querySelector('progress');
  progress.value=0;
  message(animated?'正在製作透明動畫…':'正在製作相片…');
  draw();
  try {
    await document.fonts?.ready;
    const base=(filename || '852CAMERA')+(s.bannerStyle==='blue'?'_V3Blue':'_cobalt');
    if (animated) {
      const blob=await buildAnimatedOverlayMOV(s,exportSource,assets,size,state,value=>progress.value=value);
      downloadBlob(blob,base+(reelFooterSeconds(s)?'_overlay_6s.mov':'_overlay.mov'));
    } else {
      const full=document.createElement('canvas');
      renderScene(full,s,exportSource,assets, {size});
      const blob=await canvasBlob(full,s.imageFormat,.95);
      downloadBlob(blob,base+(s.imageFormat==='image/png'?'.png':'.jpg'));
    }
    message(animated?'透明 MOV 已下載。':'相片已下載。');
  } catch (error) {
    message(error.name==='AbortError'?'已取消匯出。':error.message||'未能下載，請再試一次。',error.name!=='AbortError');
  } finally {
    job=null;
    byId('job').hidden=true;
    draw();
  }
}
byId('cancel').onclick=()=>{if(job)job.cancelled=true;};
byId('save-photo').onclick=()=>exportFile(false);
byId('save-mov').onclick=()=>exportFile(true);
function layerBox(id) {
  if(!lastScene) return null;
  if(id==='text') return lastScene.bounds.banner || lastScene.bounds.text;
  return lastScene.bounds[id];
}
function effectiveLayer(id) {return id;}
function moveLayer(id, x, y) {
  id=effectiveLayer(id);
  const box=layerBox(id);if(!box)return;
  const size=lastScene.size;
  positions[id]=constrainLayerPosition(settings(),id,{x,y},box,size);
  draw();
}
byId('active-layer').onchange=()=>{activeLayer=byId('active-layer').value;stopPreview();canvas.focus({preventScroll:true});};
byId('show-safe').onchange=()=>draw();
byId('reset-position').onclick=()=>{delete positions[effectiveLayer(activeLayer)];stopPreview();};
canvas.onpointerdown=event=>{
  if(job||event.button!==0)return;
  stopPreview();
  const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height;
  const hit=['map','logo','text'].find(id=>{const b=layerBox(id);return b&&x>=b.x&&x<=b.x+b.w&&y>=b.y-(id==='text'?canvas.width*.05:0)&&y<=b.y+b.h+canvas.width*.03;});
  if(!hit)return;
  activeLayer=hit;byId('active-layer').value=hit;
  const id=effectiveLayer(hit),b=layerBox(id);
  drag={id,pointerId:event.pointerId,offsetX:x-b.x-b.w/2,offsetY:y-b.y-b.h/2};
  canvas.setPointerCapture(event.pointerId);canvas.classList.add('dragging');canvas.focus({preventScroll:true});event.preventDefault();draw();
};
canvas.onpointermove=event=>{
  if(!drag||event.pointerId!==drag.pointerId)return;
  const r=canvas.getBoundingClientRect();
  moveLayer(drag.id,((event.clientX-r.left)*canvas.width/r.width-drag.offsetX)/canvas.width,((event.clientY-r.top)*canvas.height/r.height-drag.offsetY)/canvas.height);
};
function endDrag(){drag=null;canvas.classList.remove('dragging');}
canvas.onpointerup=event=>{if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);endDrag();};
canvas.onpointercancel=endDrag;canvas.onlostpointercapture=endDrag;
canvas.onkeydown=event=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!delta||job)return;
  event.preventDefault();stopPreview();const id=effectiveLayer(activeLayer),b=layerBox(id);if(!b)return;
  const step=event.shiftKey?10:1;
  moveLayer(id,(b.x+b.w/2+delta[0]*step)/canvas.width,(b.y+b.h/2+delta[1]*step)/canvas.height);
};

draw();
document.fonts?.ready.then(()=>draw());


function updateCaption() {
  const s=settings();
  const equipment=[s.camera,s.lens].filter(Boolean).join(' + ');
  const location=[s.venue,s.seating].filter(Boolean).join(' | ');
  const sections=[];
  if(s.eventName) sections.push('【 '+s.eventName+' 】');
  const details=[];
  if(equipment) details.push('器材：'+equipment);
  if(location) details.push('位置：'+location);
  if(details.length) sections.push(details.join('\n'));
  if(s.optionalText) sections.push(s.optionalText);
  sections.push('#租相機 #租鏡頭 #相機出租 #鏡頭出租 #演唱會 #追星鏡頭 #追星相機 #相機租借');
  byId('caption').value=sections.join('\n\n');
  byId('caption-status').textContent='';
}
byId('copy-caption').onclick=async()=>{
  const field=byId('caption');
  try {
    if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(field.value);
    byId('caption-status').textContent='已複製 Caption。';
  } catch {
    field.focus();
    field.select();
    let copied=false;
    try { copied=document.execCommand('copy'); } catch {}
    byId('caption-status').textContent=copied?'已複製 Caption。':'已選取內文，請按 Ctrl／⌘ + C，或長按文字複製。';
  }
};
form.addEventListener('input',event=>{
  if(fields.includes(event.target.name)) updateCaption();
});
updateCaption();

byId('save-brand').onclick=async()=>{
  try {const s=settings(),size=output(s),c=document.createElement('canvas');c.width=size.w;c.height=size.h;
  drawPersistentReelBrand(c.getContext('2d'),s,size.w,size.h);
  downloadBlob(await canvasBlob(c,'image/png'),'852CAMERA_reels_brand.png');message('常駐白字 PNG 已下載。');
  }catch(error){message(error.message,true);}
};
