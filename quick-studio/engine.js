const BRAND_NOTE = '852CAMERA 香港攝影器材租賃 | Google 4.9⭐好評 1300+位客人信心之選';
const FONT_OPTIONS = [['sans', 'Noto Sans · 現代黑體', '"Studio Sans", "Studio Emoji", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'], ['serif', 'Noto Serif · 經典明體', '"Studio Emoji", "Noto Serif TC", "Songti TC", serif'], ['montserrat', 'Montserrat · 簡潔英文字', '"Studio Emoji", "Montserrat", "Studio Sans", "Noto Sans TC", sans-serif'], ['inter', 'Inter · 俐落英文字', '"Studio Emoji", "Inter", "Studio Sans", "Noto Sans TC", sans-serif']];
const RATIOS = {
  reel: [1080, 1920, '9:16 · Reels'],
  story: [1080, 1920, '9:16 · Story'],
  post: [1080, 1350, '4:5 · IG 貼文'],
  square: [1080, 1080, '1:1 · 正方形'],
  portrait: [1080, 1440, '3:4 · 直度'],
  wide: [1920, 1080, '16:9 · 橫度影片'],
  photo: [1440, 1080, '4:3 · 橫度相片'],
  original: [1080, 1920, '原始比例']
};
const DEFAULTS = {
  bannerStyle: 'original',
  artwork: "classic",
  ratio: 'reel',
  resolution: '1080',
  background: 'blur',
  fit: 'contain',
  mediaX: 0,
  mediaY: 0,
  blur: 32,
  eventName: '2026 KISS OF LIFE ASIA FANMEETING TOUR <DEJA VU> IN TAIPEI',
  camera: 'Canon R7',
  lens: 'RF100500',
  venue: 'Kai Tak Arena',
  seating: 'Block A Row C',
  optionalText: '',
  brandEnabled: true,
  brandText: BRAND_NOTE,
  brandScale: 1,
  brandBottom: 3.5,
  font: 'sans',
  fontScale: 1,
  textColor: '#ffffff',
  textAlign: 'left',
  textWidth: 86,
  textOpacity: 100,
  margin: 7,
  bottom: 6.25,
  shadowEnabled: true,
  shadowStrength: 50,
  textPosition: 'bottom-left',
  accentEnabled: true,
  qrEnabled: true,
  qrUrl: 'https://852-camera.com',
  qrText: '立即租借',
  qrPosition: 'top-right',
  qrSize: 14,
  logoEnabled: true,
  logoPosition: 'top-right',
  logoSize: 28,
  logoOpacity: 100,
  mapEnabled: true,
  mapPosition: 'bottom-right',
  mapSize: 22,
  pin: null,
  zoomEnabled: false,
  zoomLevel: 2,
  zoomSize: 24,
  zoomPosition: 'top-left',
  zoomShape: 'circle',
  focus: {
    x: .5,
    y: .5
  },
  positions: {},
  imageFormat: 'image/jpeg',
  imageQuality: 95,
  videoFormat: 'auto',
  videoQuality: 'high',
  fps: 30,
  includeAudio: true,
  overlaySeconds: 5,
  overlayFadeSeconds: 1.2,
  overlayFps: 30,
  filenameSuffix: '852CAMERA'
};
const STYLE_KEYS = ['artwork', 'font', 'fontScale', 'textColor', 'textAlign', 'textWidth', 'textOpacity', 'margin', 'bottom', 'shadowEnabled', 'shadowStrength', 'textPosition', 'accentEnabled', 'positions'];
const COBALT_PRESET = {
  artwork:'cobalt', fit:'cover', fontScale:1, textWidth:94, textOpacity:100,
  textPosition:'bottom-left', textAlign:'left', textColor:'#ffffff', accentEnabled:true,
  margin:4, bottom:1, positions:{}, logoEnabled:false, qrEnabled:false, mapEnabled:false,
  brandEnabled:false
};
const BUILTIN_STYLES = [{
  name:'寶藍橫條 · B', description:'全版相片／由左至右展開', patch:COBALT_PRESET
}, {
  name: '簡約白字',
  description: '深色畫面',
  patch: {
    textColor: '#ffffff',
    textAlign: 'left',
    font: 'sans',
    fontScale: 1,
    shadowEnabled: true,
    shadowStrength: 50,
    textPosition: 'bottom-left',
    positions: {}
  }
}, {
  name: '墨黑文字',
  description: '淺色畫面',
  patch: {
    textColor: '#181818',
    textAlign: 'left',
    font: 'sans',
    fontScale: 1,
    shadowEnabled: true,
    shadowStrength: 25,
    textPosition: 'bottom-left',
    positions: {}
  }
}, {
  name: '置中留白',
  description: '柔和排版',
  patch: {
    textColor: '#ffffff',
    textAlign: 'center',
    font: 'sans',
    fontScale: .9,
    shadowEnabled: true,
    shadowStrength: 60,
    textPosition: 'bottom-center',
    textWidth: 82,
    positions: {}
  }
}, {
  name: 'Reels 安全區',
  description: '避開底部介面',
  patch: {
    textColor: '#ffffff',
    textAlign: 'left',
    font: 'sans',
    fontScale: .95,
    shadowEnabled: true,
    shadowStrength: 70,
    bottom: 17,
    margin: 7,
    textWidth: 78,
    textPosition: 'bottom-left',
    positions: {}
  }
}];
const OPAQUE_MEDIA = new WeakSet();
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
// Tuned to the user's actual Reels playback screenshot, not a universal UI guarantee.
// Keep the account/caption area clear below and reserve the wider right action rail.
// Text has an additional bottom inset for its decorative tail.
const REEL_SAFE_INSETS = Object.freeze({
  top: .14,
  bottom: .14,
  left: .06,
  right: .14
});
function getSafeArea(s, w, h) {
  return s.ratio === 'reel' ? {
    x: w * REEL_SAFE_INSETS.left,
    y: h * REEL_SAFE_INSETS.top,
    w: w * (1 - REEL_SAFE_INSETS.left - REEL_SAFE_INSETS.right),
    h: h * (1 - REEL_SAFE_INSETS.top - REEL_SAFE_INSETS.bottom)
  } : null;
}
function getLayerArea(s, id, w, h) {
  const safe = getSafeArea(s, w, h);
  if (!safe) return {
    x: 0,
    y: 0,
    w,
    h
  };
  // Reserve room for text shadows, the map border / seat pin, and the loupe outline.
  const pad = w * ({
    text: .016,
    brand: .016,
    map: .035,
    zoom: .0012
  }[id] || 0);
  return {
    x: safe.x + pad,
    y: safe.y + (id==='text' && s.artwork==='cobalt' ? w*.05 : pad),
    w: Math.max(1, safe.w - 2 * pad),
    h: Math.max(1, safe.h - w*.05 - (id==='text' && s.artwork==='cobalt' ? w*.082 : 2*pad))
  };
}
function constrainLayerPosition(s, id, p, box, size) {
  if (s.ratio !== 'reel') return {
    x: clamp(p.x, 0, 1),
    y: clamp(p.y, 0, 1)
  };
  const area = getLayerArea(s, id, size.w, size.h),
    halfW = box.w / 2,
    halfH = box.h / 2;
  return {
    x: clamp(p.x * size.w, area.x + halfW, Math.max(area.x + halfW, area.x + area.w - halfW)) / size.w,
    y: clamp(p.y * size.h, area.y + halfH, Math.max(area.y + halfH, area.y + area.h - halfH)) / size.h
  };
}
const clone = value => JSON.parse(JSON.stringify(value));
const uid = () => globalThis.crypto?.randomUUID?.() || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2);
const cleanName = (name = 'media') => name.replace(/\.[^.]+$/, '').normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 100) || 'media';
const formatTime = n => {
  n = Number.isFinite(n) ? Math.max(0, n) : 0;
  return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
};
const formatBytes = n => n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function validateSettings(input = {}) {
  const out = clone(DEFAULTS);
  for (const key of Object.keys(DEFAULTS)) if (Object.hasOwn(input, key) && typeof input[key] === typeof DEFAULTS[key]) out[key] = input[key];
  // Move the previous default brand sentence out of the main note once, without losing other notes.
  if (!Object.hasOwn(input, 'brandText') && typeof input.optionalText === 'string' && input.optionalText.includes(BRAND_NOTE)) out.optionalText = input.optionalText.replace(BRAND_NOTE, '').trim();
  const enums = {
    artwork: ['classic', 'cobalt'],
    ratio: Object.keys(RATIOS),
    resolution: ['1080', '2160', 'source'],
    background: ['blur', 'dark', 'white', 'transparent'],
    fit: ['contain', 'cover'],
    font: FONT_OPTIONS.map(x => x[0]),
    textAlign: ['left', 'center', 'right'],
    imageFormat: ['image/jpeg', 'image/png', 'image/webp'],
    videoFormat: ['auto', 'webm', 'mp4'],
    videoQuality: ['compact', 'balanced', 'high'],
    zoomShape: ['circle', 'square'],
    textPosition: ['bottom-left', 'bottom-center', 'bottom-right', 'top-left', 'top-center', 'top-right']
  };
  for (const [key, values] of Object.entries(enums)) if (!values.includes(out[key])) out[key] = DEFAULTS[key];
  for (const key of ['qrPosition', 'logoPosition', 'mapPosition', 'zoomPosition']) if (!['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(out[key])) out[key] = DEFAULTS[key];
  const ranges = {
    fontScale: [.5, 2],
    textWidth: [30, 94],
    textOpacity: [10, 100],
    margin: [2, 15],
    bottom: [1, 30],
    shadowStrength: [0, 100],
    brandScale: [.5, 1.5],
    brandBottom: [1, 25],
    qrSize: [8, 30],
    logoSize: [8, 40],
    logoOpacity: [10, 100],
    mapSize: [10, 38],
    zoomLevel: [2, 8],
    zoomSize: [12, 45],
    blur: [0, 70],
    imageQuality: [50, 100],
    mediaX: [-100, 100],
    mediaY: [-100, 100],
    overlaySeconds: [2, 15],
    overlayFadeSeconds: [.3, 3]
  };
  for (const [key, [a, b]] of Object.entries(ranges)) out[key] = Number.isFinite(out[key]) ? clamp(out[key], a, b) : DEFAULTS[key];
  if (![30, 60].includes(out.fps)) out.fps = 30;
  if (![30, 60].includes(out.overlayFps)) out.overlayFps = 30;
  out.overlayFadeSeconds = Math.min(out.overlayFadeSeconds, Math.floor((out.overlaySeconds - .2) * 10) / 10);
  if (!/^#[\da-f]{6}$/i.test(out.textColor)) out.textColor = DEFAULTS.textColor;
  for (const key of ['eventName', 'camera', 'lens', 'venue', 'seating', 'optionalText', 'brandText', 'qrUrl', 'qrText', 'filenameSuffix']) out[key] = out[key].slice(0, 4096);
  const point = p => p && typeof p === 'object' && Number.isFinite(p.x) && Number.isFinite(p.y) ? {
    x: clamp(p.x, 0, 1),
    y: clamp(p.y, 0, 1)
  } : null;
  out.pin = point(input.pin);
  out.focus = point(input.focus) || clone(DEFAULTS.focus);
  out.positions = {};
  if (input.positions && typeof input.positions === 'object') for (const key of ['text', 'brand', 'qr', 'logo', 'map', 'zoom']) {
    const p = point(input.positions[key]);
    if (p) out.positions[key] = p;
  }
  return out;
}
function getOutputSize(s, source) {
  const mw = source?.videoWidth || source?.naturalWidth || source?.width || 1080,
    mh = source?.videoHeight || source?.naturalHeight || source?.height || 1920;
  let [w, h] = s.ratio === 'original' ? [mw, mh] : RATIOS[s.ratio];
  let scale = s.resolution === 'source' ? s.ratio === 'original' ? 1 : Math.max(mw / w, mh / h) : s.resolution === '2160' ? 2160 / Math.min(w, h) : 1080 / Math.min(w, h);
  w = Math.max(1, Math.round(w * scale));
  h = Math.max(1, Math.round(h * scale));
  return {
    w,
    h,
    tooLarge: w * h > (source?.tagName === 'VIDEO' ? 33554432 : 134217728) || Math.max(w, h) > 16384
  };
}
function rounded(ctx, x, y, w, h, r = 8) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
const textSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, {
  granularity: 'grapheme'
}) : null;
function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const p of String(text).split(/\r?\n/)) {
    let line = '';
    for (const word of p.match(/\S+\s*|\s+/gu) || ['']) {
      if (ctx.measureText(line + word).width <= maxWidth) {
        line += word;
        continue;
      }
      if (line.trim()) {
        lines.push(line.trimEnd());
        line = '';
      }
      if (ctx.measureText(word).width <= maxWidth) {
        line = word.trimStart();
        continue;
      }
      for (const char of textSegmenter ? Array.from(textSegmenter.segment(word), x => x.segment) : Array.from(word)) {
        if (line && ctx.measureText(line + char).width > maxWidth) {
          lines.push(line.trimEnd());
          line = '';
        }
        line += char;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
function mediaGeometry(source, s, w, h) {
  const mw = source?.videoWidth || source?.naturalWidth || source?.width || w,
    mh = source?.videoHeight || source?.naturalHeight || source?.height || h;
  const scale = s.fit === 'cover' ? Math.max(w / mw, h / mh) : Math.min(w / mw, h / mh),
    iw = mw * scale,
    ih = mh * scale;
  return {
    x: (w - iw) * (s.mediaX + 100) / 200,
    y: (h - ih) * (s.mediaY + 100) / 200,
    w: iw,
    h: ih,
    mw,
    mh,
    scale
  };
}
// A gentle, deterministic pop shared by live preview and alpha MOV frames.
function applyAccessoryPop(ctx, box, progress = 1) {
  const p = clamp(progress, 0, 1);
  if (p >= 1) return;
  const eased = 1 - Math.pow(1 - p, 3);
  const scale = .84 + .16 * eased;
  ctx.globalAlpha *= p * p * (3 - 2 * p);
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
}
function drawPersistentReelBrand(ctx, s, w, h) {
  if(s.ratio !== 'reel') return;
  const area=getSafeArea(s,w,h);
  ctx.save();
  ctx.globalAlpha=1;
  ctx.font=`500 ${w*.023}px "Noto Sans TC","Microsoft JhengHei",sans-serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
  ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=w*.003;ctx.shadowOffsetY=w*.001;
  ctx.fillText('852CAMERA 香港相機、鏡頭、演唱會手機租借',w/2,area.y+area.h-w*.017,w*(1-2*Math.max(REEL_SAFE_INSETS.left,REEL_SAFE_INSETS.right)-.03));
  ctx.restore();
}
function renderScene(canvas, s, source, assets = {}, opts = {}) {
  const size = opts.size || getOutputSize(s, source),
    w = size.w,
    h = size.h;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  const bounds = {},
    warnings = [],
    margin = w * s.margin / 100,
    gap = w * .018,
    transparent = opts.overlayOnly || s.background === 'transparent';
  const geometry = mediaGeometry(source, s, w, h);
  if (!transparent) {
    ctx.fillStyle = s.background === 'white' ? '#ffffff' : '#101722';
    ctx.fillRect(0, 0, w, h);
    if (s.background === 'blur' && source && !((source.tagName === 'VIDEO' || OPAQUE_MEDIA.has(source)) && geometry.w >= w * .997 && geometry.h >= h * .997)) {
      ctx.save();
      ctx.filter = `blur(${s.blur * w / 1080}px) brightness(.48)`;
      const k = Math.max(w / geometry.mw, h / geometry.mh) * 1.08;
      ctx.drawImage(source, (w - geometry.mw * k) / 2, (h - geometry.mh * k) / 2, geometry.mw * k, geometry.mh * k);
      ctx.restore();
    }
  }
  if (source && !opts.overlayOnly) ctx.drawImage(source, geometry.x, geometry.y, geometry.w, geometry.h);
  const safeArea = getSafeArea(s, w, h);
  // Enforce the same guardrail in previews, image / batch exports, overlays and video frames.
  // Full-bleed media stays unchanged; only watermark layers use this placement area.
  if (safeArea) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(safeArea.x, safeArea.y, safeArea.w, safeArea.h);
    ctx.clip();
  }
  const beginLayer = id => {
    if (!opts.onlyLayer) return;
    ctx.save();
    const visible = opts.onlyLayer === id || opts.onlyLayer === 'accessories' && !['text','brand'].includes(id) || opts.onlyLayer === 'other-accessories' && !['text','brand','logo','map'].includes(id);
    if (!visible) {ctx.beginPath();ctx.rect(0,0,0,0);ctx.clip();}
  };
  const endLayer = () => {if (opts.onlyLayer) ctx.restore()};
  const family = (FONT_OPTIONS.find(x => x[0] === s.font) || FONT_OPTIONS[0])[2];
  const custom = (id, x, y, bw, bh) => {
    const p = s.positions[id],
      area = getLayerArea(s, id, w, h);
    return {
      x: clamp(p ? p.x * w - bw / 2 : x, area.x, Math.max(area.x, area.x + area.w - bw)),
      y: clamp(p ? p.y * h - bh / 2 : y, area.y, Math.max(area.y, area.y + area.h - bh)),
      w: bw,
      h: bh
    };
  };
  if (s.bannerStyle === 'blue') {
    drawBlue(ctx,s,assets,size,opts,bounds,custom,beginLayer,endLayer);
    if (safeArea) ctx.restore();
    if (!opts.onlyLayer) drawPersistentReelBrand(ctx,s,w,h);
    ctx.restore();
    return {bounds,warnings,geometry,size,safeArea};
  }
  // The brand footer is a separate, centered text layer with its own content, size and bottom spacing.
  let brandRect = null,
    brandLines = [],
    brandFontSize = 0,
    brandLineHeight = 0;
  if (s.brandEnabled && s.brandText.trim()) {
    let brandFit = s.brandScale;
    const area = getLayerArea(s, 'brand', w, h),
      maxWidth = Math.min(w * .9, area.w),
      maxHeight = Math.min(h * .22, area.h);
    for (let attempt = 0; attempt < 60; attempt++) {
      brandFontSize = w * .017 * brandFit;
      brandLineHeight = brandFontSize * 1.42;
      ctx.font = `400 ${brandFontSize}px ${family}`;
      brandLines = wrapText(ctx, s.brandText, maxWidth);
      if (brandLineHeight * brandLines.length <= maxHeight) break;
      brandFit *= .9;
    }
    const bw = Math.max(1, ...brandLines.map(line => ctx.measureText(line).width)),
      bh = brandLineHeight * brandLines.length;
    brandRect = custom('brand', (w - bw) / 2, (safeArea ? safeArea.y + safeArea.h : h) - h * s.brandBottom / 100 - bh, bw, bh);
  }
  const rows = [{
    text: s.eventName,
    ratio: .026,
    weight: 500,
    alpha: 1,
    gap: 0
  }, {
    text: [s.camera, s.lens].filter(Boolean).join(' + '),
    ratio: .021,
    weight: 500,
    alpha: .94,
    gap: .011
  }, {
    text: [s.venue, s.seating].filter(Boolean).join(' | '),
    ratio: .020,
    weight: 400,
    alpha: .9,
    gap: .0045
  }, {
    text: s.optionalText,
    ratio: .0185,
    weight: 400,
    alpha: .88,
    gap: .009
  }].filter(x => x.text.trim());
  const isCobalt = s.artwork === 'cobalt';
  const textArea = getLayerArea(s, 'text', w, h);
  const textW = Math.min(w-margin*2,w*s.textWidth/100,textArea.w);
  const accentWidth = Math.max(1, w * .0035 * clamp(s.fontScale, .65, 1.5)),
    accentGap = w * .014;
  const accentInset = s.accentEnabled ? accentWidth + accentGap : 0;
  const contentW = Math.max(1, textW - (isCobalt ? w * .09 : accentInset));
  const maxTextHeight = safeArea ? Math.max(1, Math.min(h * .7, textArea.h - (brandRect ? brandRect.h + gap : 0))) : h * .7;
  let textH = 0,
    scale = s.fontScale,
    layout = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    textH = 0;
    layout = rows.map((r, i) => {
      const headline = isCobalt && r.ratio === .026;
      let size = w * (isCobalt ? headline ? .059 : r.ratio === .021 ? .040 : .028 : r.ratio) * scale;
      const weight = isCobalt ? headline ? 900 : 700 : r.weight;
      const setFont = () => ctx.font = `${isCobalt && (headline || r.ratio === .021) ? 'italic ' : ''}${weight} ${size}px ${isCobalt ? '"Noto Sans TC","Microsoft JhengHei",sans-serif' : family}`;
      setFont();
      if (headline && ctx.measureText(r.text).width > contentW) {
        size *= Math.max(.65, contentW / ctx.measureText(r.text).width);
        setFont();
      }
      const lines = wrapText(ctx, r.text, contentW),
        lh = size * 1.42,
        g = i ? w * r.gap * scale : 0;
      textH += lh * lines.length + g;
      return {
        ...r,
        size,
        fontSpec:ctx.font,
        headline,
        lines,
        lh,
        g
      };
    });
    if (textH <= maxTextHeight) break;
    scale *= .9;
  }
  if (scale < s.fontScale * .8) warnings.push('文字較多，已按版面縮小字級。');
  let tx = s.textPosition.endsWith('right') ? w - margin - textW : s.textPosition.endsWith('center') ? (w - textW) / 2 : margin;
  let ty = s.textPosition.startsWith('top') ? (safeArea ? safeArea.y : 0) + margin : (safeArea ? safeArea.y + safeArea.h : h) - h * s.bottom / 100 - textH;
  if (isCobalt && s.accentEnabled && s.textPosition.startsWith('top')) ty += w * .047;
  if (!s.textPosition.startsWith('top') && brandRect && brandRect.y > h * .5) ty = Math.min(ty, brandRect.y - gap - textH);
  const textRect = custom('text',tx,ty,textW,textH);
  if(rows.length) bounds.banner = textRect;
  if (rows.length) bounds.text = textRect;
  // Keep the navy accent inside the draggable text layer, with space reserved for the text.
  const accentRight = s.textAlign === 'right' || s.textAlign === 'center' && (s.positions.text ? s.positions.text.x > .5 : s.textPosition.endsWith('right'));
  const contentX = textRect.x + (accentRight ? 0 : accentInset);
  beginLayer('text');
  if (rows.length && s.accentEnabled && !isCobalt) {
    const topInset = layout[0].size * .12,
      bottomInset = layout[layout.length - 1].lh * .16;
    ctx.save();
    ctx.globalAlpha = s.textOpacity / 100;
    ctx.fillStyle = '#0f2f5d';
    ctx.fillRect(accentRight ? textRect.x + textW - accentWidth : textRect.x, textRect.y + topInset, accentWidth, Math.max(1, textH - topInset - bottomInset));
    ctx.restore();
  }
  if (isCobalt && rows.length) {
    drawCobaltBanner(ctx, textRect, layout, s, w, opts.cobaltProgress);

  }
  const shadow = s.shadowEnabled ? s.shadowStrength / 100 : 0;
  const color = s.textColor,
    lum = (.2126 * parseInt(color.slice(1, 3), 16) + .7152 * parseInt(color.slice(3, 5), 16) + .0722 * parseInt(color.slice(5, 7), 16)) / 255;
  const shadowRGB = lum > .5 ? '0,0,0' : '255,255,255',
    edge = Math.max(0, (shadow - .6) / .4);
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = s.textAlign;
  ctx.globalAlpha = s.textOpacity / 100;
  ctx.shadowColor = shadow ? `rgba(${shadowRGB},${clamp(.3 + .7 * shadow, 0, 1)})` : 'transparent';
  ctx.shadowBlur = shadow ? w * (.0009 + .0032 * shadow) : 0;
  ctx.shadowOffsetY = shadow ? w * (.0004 + .0012 * shadow) : 0;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(.01, w * .0015 * edge);
  ctx.strokeStyle = `rgba(${shadowRGB},${edge * .75})`;
  const textX = s.textAlign === 'center' ? contentX + contentW / 2 : s.textAlign === 'right' ? contentX + contentW : contentX;
  let y = textRect.y;
  for (const row of isCobalt ? [] : layout) {
    y += row.g;
    ctx.font = `${row.weight} ${row.size}px ${family}`;
    ctx.fillStyle = color;
    for (const line of row.lines) {
      ctx.globalAlpha = s.textOpacity / 100 * row.alpha;
      if (edge) ctx.strokeText(line, textX, y);
      ctx.fillText(line, textX, y);
      y += row.lh;
    }
  }
  ctx.restore();
  endLayer();
  if (isCobalt && s.accentEnabled && !s.logoEnabled) {
    beginLayer('cobalt-mark');
    drawCobaltMark(ctx, safeArea?.x ?? margin, safeArea?.y ?? margin, w);
    endLayer();
  }
  if (brandRect) {
    beginLayer('brand');
    bounds.brand = brandRect;
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.font = `400 ${brandFontSize}px ${family}`;
    ctx.globalAlpha = s.textOpacity / 100 * .9;
    ctx.fillStyle = color;
    ctx.shadowColor = shadow ? `rgba(${shadowRGB},${clamp(.3 + .7 * shadow, 0, 1)})` : 'transparent';
    ctx.shadowBlur = shadow ? w * (.0009 + .0032 * shadow) : 0;
    ctx.shadowOffsetY = shadow ? w * (.0004 + .0012 * shadow) : 0;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(.01, w * .0015 * edge);
    ctx.strokeStyle = `rgba(${shadowRGB},${edge * .75})`;
    brandLines.forEach((line, i) => {
      const by = brandRect.y + i * brandLineHeight,
        bx = brandRect.x + brandRect.w / 2;
      if (edge) ctx.strokeText(line, bx, by);
      ctx.fillText(line, bx, by);
    });
    ctx.restore();
  }
  if (brandRect) endLayer();
  const stack = {};
  const place = (id, bw, bh, anchor) => {
    const right = anchor.endsWith('right'),
      top = anchor.startsWith('top');
    let x = right ? w - margin - bw : margin;
    const area = getLayerArea(s, id, w, h),
      topEdge = safeArea ? Math.max(margin, area.y) : margin,
      bottomEdge = safeArea ? Math.min(h - margin, area.y + area.h) : h - margin;
    let y = top ? topEdge + (stack[anchor] || 0) : Math.min(bottomEdge, rows.length && textRect.y > h * .4 ? textRect.y - gap : bottomEdge, brandRect && brandRect.y > h * .4 ? brandRect.y - gap : bottomEdge) - bh - (stack[anchor] || 0);
    const box = custom(id, x, y, bw, bh);
    if (!s.positions[id]) stack[anchor] = (stack[anchor] || 0) + bh + gap;
    bounds[id] = box;
    return box;
  };
  if (assets.logo && s.logoEnabled) {
    beginLayer('logo');
    const img = assets.logo,
      area = getLayerArea(s, 'logo', w, h),
      maxW = Math.min(w * s.logoSize / 100, area.w),
      maxH = Math.min(h * .4, area.h),
      k = Math.min(maxW / img.width, maxH / img.height),
      b = place('logo', img.width * k, img.height * k, s.logoPosition);
    ctx.save();
    ctx.globalAlpha = s.logoOpacity / 100;
      applyAccessoryPop(ctx, b, opts.cobaltProgress);
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
    ctx.restore();
    endLayer();
  }
  if (assets.qr && s.qrEnabled && s.qrUrl.trim()) {
    beginLayer('qr');
    let bw = w * s.qrSize / 100,
      pad = bw * .085,
      qs = bw - 2 * pad,
      fs = bw * .12;
    ctx.font = `500 ${fs}px ${family}`;
    const lines = s.qrText.trim() ? wrapText(ctx, s.qrText, bw - 2 * pad) : [];
    let bh = bw + (lines.length ? lines.length * fs * 1.3 + pad * .45 : 0);
    const area = getLayerArea(s, 'qr', w, h),
      fit = safeArea ? Math.min(1, area.w / bw, area.h / bh) : 1;
    bw *= fit;
    pad *= fit;
    qs *= fit;
    fs *= fit;
    bh *= fit;
    const b = place('qr', bw, bh, s.qrPosition);
    ctx.save();
    rounded(ctx, b.x, b.y, b.w, b.h, bw * .035);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.drawImage(assets.qr, b.x + pad, b.y + pad, qs, qs);
    ctx.font = `500 ${fs}px ${family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#20242b';
    lines.forEach((line, i) => ctx.fillText(line, b.x + b.w / 2, b.y + bw - pad * .45 + i * fs * 1.3));
    ctx.restore();
    endLayer();
  }
  if (s.zoomEnabled && source) {
    beginLayer('zoom');
    let bw = w * s.zoomSize / 100;
    const label = s.zoomLevel.toFixed(1).replace('.0', '') + '× 局部放大';
    ctx.save();
    ctx.font = `500 ${w * .013}px ${family}`;
    let labelW = ctx.measureText(label).width + w * .015;
    ctx.restore();
    const area = getLayerArea(s, 'zoom', w, h),
      outerW = safeArea ? Math.max(bw, labelW) : bw,
      fit = safeArea ? Math.min(1, area.w / outerW, area.h / (bw + w * .025)) : 1,
      unit = w * fit;
    bw *= fit;
    labelW *= fit;
    const b = place('zoom', outerW * fit, bw + unit * .025, s.zoomPosition),
      zx = b.x + (b.w - bw) / 2,
      focus = s.focus || {
        x: .5,
        y: .5
      };
    const crop = Math.min(bw / (geometry.scale * s.zoomLevel), geometry.mw, geometry.mh),
      sx = clamp(focus.x * geometry.mw - crop / 2, 0, geometry.mw - crop),
      sy = clamp(focus.y * geometry.mh - crop / 2, 0, geometry.mh - crop);
    ctx.save();
    ctx.beginPath();
    if (s.zoomShape === 'circle') ctx.arc(zx + bw / 2, b.y + bw / 2, bw / 2, 0, Math.PI * 2);else rounded(ctx, zx, b.y, bw, bw, unit * .006);
    ctx.fillStyle = '#101722';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(source, sx, sy, crop, crop, zx, b.y, bw, bw);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    if (s.zoomShape === 'circle') ctx.arc(zx + bw / 2, b.y + bw / 2, bw / 2, 0, Math.PI * 2);else rounded(ctx, zx, b.y, bw, bw, unit * .006);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = unit * .002;
    ctx.stroke();
    ctx.font = `500 ${unit * .013}px ${family}`;
    rounded(ctx, zx + bw / 2 - labelW / 2, b.y + bw - unit * .008, labelW, unit * .027, unit * .006);
    ctx.fillStyle = '#101722';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, zx + bw / 2, b.y + bw + unit * .0055);
    ctx.restore();
    endLayer();
  }
  if (assets.map && s.mapEnabled) {
    beginLayer('map');
    const img = assets.map,
      area = getLayerArea(s, 'map', w, h),
      k = Math.min(w * s.mapSize / 100 / img.width, h * .4 / img.height, area.w / img.width, area.h / img.height),
      bw = img.width * k,
      bh = img.height * k,
      b = place('map', bw, bh, s.mapPosition);
    bounds.map = b;
    ctx.save();
    applyAccessoryPop(ctx, b, opts.cobaltProgress);
    ctx.fillStyle = '#fff';
    const border = w*.003;
    ctx.fillRect(b.x-border,b.y-border,b.w+2*border,b.h+2*border);
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
    if (s.pin) {
      const px = b.x + s.pin.x * b.w,
        py = b.y + s.pin.y * b.h,
        ps = w * .00155;
      ctx.translate(px, py);
      ctx.scale(ps, ps);
      ctx.translate(-12, -22);
      const pin = new Path2D('M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z');
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#fff';
      ctx.stroke(pin);
      ctx.fillStyle = '#df384b';
      ctx.fill(pin);
    }
    ctx.restore();
  }
  if (assets.map && s.mapEnabled) endLayer();
  if (safeArea) ctx.restore();
  if(!opts.onlyLayer) drawPersistentReelBrand(ctx,s,w,h);
  const entries = Object.entries(bounds).filter(([id])=>id!=='banner');
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    const a = entries[i][1],
      b = entries[j][1];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > w * .008 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > h * .008) {
      if (!warnings.includes('部分圖層重疊，可拖曳調整位置。')) warnings.push('部分圖層重疊，可拖曳調整位置。');
    }
  }
  if (opts.safeZone && s.ratio === 'reel') {
    const a = safeArea;
    ctx.save();
    ctx.fillStyle = 'rgba(235,40,55,.32)';
    ctx.fillRect(0, 0, w, a.y);
    ctx.fillRect(0, a.y + a.h, w, h - a.y - a.h);
    ctx.fillRect(0, a.y, a.x, a.h);
    ctx.fillRect(a.x + a.w, a.y, w - a.x - a.w, a.h);
    ctx.strokeStyle = '#ff6572';
    ctx.lineWidth = w * .002;
    ctx.setLineDash([w * .008, w * .006]);
    ctx.strokeRect(a.x, a.y, a.w, a.h);
    ctx.font = `600 ${w * .024}px ${FONT_OPTIONS[0][2]}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(75,0,0,.85)';
    ctx.shadowBlur = w * .003;
    ctx.shadowOffsetY = w * .0015;
    ctx.fillText('頂部介面 · 預留 14%', w / 2, a.y / 2);
    ctx.fillText('底部介面與字幕 · 預留 14%', w / 2, a.y + a.h + (h - a.y - a.h) / 2);
    ctx.restore();
  }
  if (opts.selected && bounds[opts.selected]) {
    const b = bounds[opts.selected],
      p = w * .006;
    ctx.save();
    ctx.strokeStyle = '#89b7ff';
    ctx.lineWidth = w * .0016;
    ctx.setLineDash([w * .006, w * .004]);
    ctx.strokeRect(b.x - p, b.y - p, b.w + 2 * p, b.h + 2 * p);
    ctx.restore();
  }
  ctx.restore();
  return {
    bounds,
    warnings,
    geometry,
    size,
    safeArea
  };
}
function canvasBlob(canvas, type = 'image/png', quality = .95) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('無法建立圖片，請降低輸出尺寸後再試。')), type, quality);
    } catch (e) {
      reject(e);
    }
  });
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
// Mirror the entrance at the end, including a transparent final encoded frame.
// Keep the original animation timing. Its final Reels frame contains only the footer.
function reelFooterSeconds(s) {
  return s.ratio === 'reel' && s.artwork === 'cobalt' ? 1 : 0;
}
function appendReelFooter(samples, s) {
  const count = Math.round(reelFooterSeconds(s) * s.overlayFps);
  if (count && samples.length) {
    const footer = samples[samples.length - 1];
    for (let i = 0; i < count; i++) samples.push(footer);
  }
}
function overlayAnimationProgress(seconds, s) {
  const end = Math.max(0, s.overlaySeconds - 1 / s.overlayFps);
  const fade = Math.min(s.overlayFadeSeconds, end / 2);
  return fade > 0 ? clamp(Math.min(seconds, end-seconds) / fade, 0, 1) : 0;
}
function prepareOverlayAnimation(settings, source, assets, size, canvasFactory = () => document.createElement('canvas')) {
  const s = clone(settings), surfaces = [], layers = {};
  const make = () => { const canvas = canvasFactory(); canvas.width = size.w; canvas.height = size.h; surfaces.push(canvas); return canvas; };
  let scene;
  for (const id of ['text', 'brand', 'other-accessories', 'logo', 'map', 'complete']) {
    const canvas = make();
    const result = renderScene(canvas, s, source, assets, {size, overlayOnly:true, onlyLayer:id === 'complete' ? null : id});
    layers[id] = canvas; if (id === 'complete') scene = result;
  }
  const scratch = make(), scratchCtx = scratch.getContext('2d');
  const drawText = (ctx, id, progress, opacity, reducedMotion) => {
    const box = scene.bounds[id]; if (!box) return;
    if (reducedMotion) { ctx.save(); ctx.globalAlpha = opacity; ctx.drawImage(layers[id], 0, 0); ctx.restore(); return; }
    const pad = size.w * .025, left = box.x - pad, right = box.x + box.w + pad;
    if (s.artwork === 'cobalt' && id === 'text') {
      ctx.save();
      clipCobaltReveal(ctx, box, progress, size.w);
      ctx.drawImage(layers[id], 0, 0);
      ctx.restore();
      return;
    }
    const width = right - left, feather = Math.max(1, width * .14), ease = 1 - Math.pow(1 - progress, 3);
    scratchCtx.clearRect(0, 0, size.w, size.h);
    scratchCtx.globalCompositeOperation = 'source-over';
    scratchCtx.drawImage(layers[id], 0, 0);
    let gradient;
    if (s.textAlign === 'right') {
      const edge = right - ease * (width + feather);
      gradient = scratchCtx.createLinearGradient(edge, 0, edge + feather, 0);
      gradient.addColorStop(0, 'rgba(0,0,0,0)'); gradient.addColorStop(1, 'rgba(0,0,0,1)');
    } else if (s.textAlign === 'center') {
      const center = (left + right) / 2, extent = Math.max(.001, ease * (width / 2 + feather));
      const stop = Math.min(.5, feather / (extent * 2));
      gradient = scratchCtx.createLinearGradient(center - extent, 0, center + extent, 0);
      gradient.addColorStop(0, 'rgba(0,0,0,0)'); gradient.addColorStop(stop, 'rgba(0,0,0,1)');
      gradient.addColorStop(1 - stop, 'rgba(0,0,0,1)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      const edge = left + ease * (width + feather) - feather;
      gradient = scratchCtx.createLinearGradient(edge, 0, edge + feather, 0);
      gradient.addColorStop(0, 'rgba(0,0,0,1)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
    }
    scratchCtx.globalCompositeOperation = 'destination-in'; scratchCtx.fillStyle = gradient;
    scratchCtx.fillRect(0, 0, size.w, size.h); scratchCtx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalAlpha = opacity; ctx.drawImage(scratch, 0, 0); ctx.restore();
  };
  return {
    scene,
    draw(canvas, seconds, reducedMotion = false) {
      if (canvas.width !== size.w) canvas.width = size.w;
      if (canvas.height !== size.h) canvas.height = size.h;
      const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, size.w, size.h);
      const p = overlayAnimationProgress(seconds, s);
      if (s.artwork === 'cobalt' && !reducedMotion) {
        renderScene(canvas, s, source, assets, {size, overlayOnly:true, cobaltProgress:p});
        return;
      }
      if (p <= 0) return;
      if (p >= 1) { ctx.drawImage(layers.complete, 0, 0); return; }
      const opacity = Math.sin(p * Math.PI / 2);
      drawText(ctx, 'text', p, opacity, reducedMotion); drawText(ctx, 'brand', p, opacity, reducedMotion);
      ctx.save(); ctx.globalAlpha = opacity; ctx.drawImage(layers['other-accessories'], 0, 0); ctx.restore();
        for (const id of ['logo', 'map']) {
          const box = scene.bounds[id];
          if (!box) continue;
          ctx.save();
          if (reducedMotion) ctx.globalAlpha = opacity;
          else applyAccessoryPop(ctx, box, p);
          ctx.drawImage(layers[id], 0, 0);
          ctx.restore();
        }
    },
    dispose() { for (const canvas of surfaces) canvas.width = canvas.height = 1; }
  };
}

// An independently implemented all-keyframe QuickTime Animation encoder, 32-bit ARGB.
// Packet grammar: https://ffmpeg.org/doxygen/trunk/qtrleenc_8c_source.html
function encodeAlphaRLE(rgba, width, height) {
  if (rgba.length !== width * height * 4) throw new Error('動畫畫面資料不完整。');
  const pixels = new Uint32Array(rgba.buffer, rgba.byteOffset, width * height);
  const output = new Uint8Array(8 + height * (2 + Math.ceil(width / 127)) + width * height * 4);
  let at = 6;
  const pixel = index => { const i = index * 4; output[at++] = rgba[i + 3]; output[at++] = rgba[i]; output[at++] = rgba[i + 1]; output[at++] = rgba[i + 2]; };
  for (let y = 0; y < height; y++) {
    output[at++] = 1; let x = 0; const row = y * width;
    while (x < width) {
      let run = 1;
      while (run < 127 && x + run < width && pixels[row + x] === pixels[row + x + run]) run++;
      if (run > 1) { output[at++] = 256 - run; pixel(row + x); x += run; }
      else {
        const start = x++;
        while (x < width && x - start < 127) {
          if (x + 1 < width && pixels[row + x] === pixels[row + x + 1]) break;
          x++;
        }
        output[at++] = x - start;
        for (let n = start; n < x; n++) pixel(row + n);
      }
    }
    output[at++] = 255;
  }
  output[at++] = 0; new DataView(output.buffer).setUint32(0, at, false);
  return output.slice(0, at);
}

// Minimal QuickTime file with exact frame timing, straight alpha, and independently decodable samples.
// https://developer.apple.com/documentation/quicktime-file-format/video_sample_description
function makeAlphaMOV(samples, width, height, fps) {
  if (!samples.length || ![30, 60].includes(fps)) throw new Error('透明影片的幀率或畫面數目不正確。');
  const text = value => Uint8Array.from(value, c => c.charCodeAt(0));
  const u16 = n => Uint8Array.of((n >>> 8) & 255, n & 255);
  const u32 = n => Uint8Array.of((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
  const zero = n => new Uint8Array(n);
  const join = (...parts) => { const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0)); let at = 0; for (const p of parts) {out.set(p, at); at += p.length;} return out; };
  const box = (type, ...parts) => { const body = join(...parts); return join(u32(8 + body.length), text(type), body); };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const matrix = join(...[65536,0,0,0,65536,0,0,0,1073741824].map(u32));
  const ftyp = box('ftyp', text('qt  '), u32(512), text('qt  '));
  const frameCount = samples.length, dataSize = samples.reduce((sum, s) => sum + s.byteLength, 0);
  if (dataSize > 384 * 1024 * 1024) throw new Error('透明影片超過 384 MB，請縮短片長或降低解析度／幀率。');
  const mvhd = full('mvhd', 0, u32(0),u32(0),u32(fps),u32(frameCount),u32(65536),u16(256),zero(10),matrix,zero(24),u32(2));
  const tkhd = full('tkhd', 7, u32(0),u32(0),u32(1),u32(0),u32(frameCount),zero(8),u16(0),u16(0),u16(0),u16(0),matrix,u32(width * 65536),u32(height * 65536));
  const mdhd = full('mdhd', 0, u32(0),u32(0),u32(fps),u32(frameCount),u16(0x55c4),u16(0));
  const hdlr = full('hdlr', 0, u32(0),text('vide'),zero(12),text('852.CAMERA Alpha Video\0'));
  const compressor = zero(32), name = text('Animation'); compressor[0] = name.length; compressor.set(name, 1);
  const description = box('rle ', zero(6),u16(1),u16(0),u16(0),u32(0),u32(0),u32(1024),u16(width),u16(height),u32(72 * 65536),u32(72 * 65536),u32(0),u16(1),compressor,u16(32),u16(65535));
  const stsd = full('stsd',0,u32(1),description), stts = full('stts',0,u32(1),u32(frameCount),u32(1));
  const stsc = full('stsc',0,u32(1),u32(1),u32(frameCount),u32(1));
  const stsz = full('stsz',0,u32(0),u32(frameCount),join(...samples.map(s => u32(s.byteLength))));
  const stco = full('stco',0,u32(1),u32(ftyp.length + 8));
  const stbl = box('stbl',stsd,stts,stsc,stsz,stco);
  const dinf = box('dinf',full('dref',0,u32(1),full('url ',1)));
  const minf = box('minf',full('vmhd',1,u16(0),zero(6)),dinf,stbl);
  const moov = box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)));
  return new Blob([ftyp,join(u32(dataSize + 8),text('mdat')),...samples,moov], {type:'video/quicktime'});
}

async function buildAnimatedOverlayMOV(settings, source, assets, size, state, onProgress = () => {}, canvasFactory = () => document.createElement('canvas')) {
  const s = validateSettings(settings);
  if (size.w * size.h > 9000000 || Math.max(size.w,size.h) > 8192) throw new Error('動畫水印尺寸較大，請改用 1080 或 2160 解析度。');
  const canvas = canvasFactory(); canvas.width = size.w; canvas.height = size.h;
  let animation;
  const samples = [], frameCount = Math.round(s.overlaySeconds * s.overlayFps);
  let finalPacket = null, bytes = 0;
  try {
    if (state.cancelled) throw new DOMException('Cancelled','AbortError');
    animation = prepareOverlayAnimation(s, source, assets, size, canvasFactory);
    if (!Object.keys(animation.scene.bounds).length) throw new Error('目前沒有可匯出的文字或配件，請先加入水印內容。');
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    for (let frame = 0; frame < frameCount; frame++) {
      if (state.cancelled) throw new DOMException('Cancelled','AbortError');
      const seconds = frame / s.overlayFps;
      const holding = overlayAnimationProgress(seconds,s) >= 1;
      let packet = holding ? finalPacket : null;
      if (!packet) {
        animation.draw(canvas, seconds);
        packet = encodeAlphaRLE(ctx.getImageData(0,0,size.w,size.h).data,size.w,size.h);
        if (holding) finalPacket = packet;
      }
      bytes += packet.byteLength;
      if (bytes > 384 * 1024 * 1024) throw new Error('透明影片超過 384 MB，請縮短片長或降低解析度／幀率。');
      samples.push(packet); onProgress((frame + 1) / frameCount * 97, `正在製作透明動畫 ${frame + 1} / ${frameCount} 格`);
      // Yield to painting and cancellation, including while reusing the held final frame.
      if (frame % 3 === 0) await new Promise(resolve => setTimeout(resolve,0));
    }
    if (state.cancelled) throw new DOMException('Cancelled','AbortError');
    onProgress(99,'正在封裝透明 MOV…');
    appendReelFooter(samples,s);
    return makeAlphaMOV(samples,size.w,size.h,s.overlayFps);
  } finally { animation?.dispose(); canvas.width = canvas.height = 1; samples.length = 0; }
}

