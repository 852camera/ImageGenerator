
'use strict';

const COBALT_COLORS = Object.freeze({blue:'#2455F5', light:'#6C9FFF', ink:'#101729', white:'#FFFFFF'});

function cobaltPanel(ctx, x, y, width, height, lean, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + lean, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width - lean, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();
  ctx.fill();
}

function clipCobaltReveal(ctx, box, progress, width) {
  const t = Math.max(0, Math.min(1, progress));
  const ease = 1 - (1 - t) ** 3;
  const slant = Math.min(box.w * .18, width * .047);
  const edge = box.x - slant + (box.w + slant * 2) * ease;
  const left = box.x - width * .035;
  ctx.beginPath();
  if (t > 0) {
    const top = box.y - width * .07;
    const bottom = box.y + box.h + width * .06;
    ctx.moveTo(left, top);
    ctx.lineTo(edge + slant, top);
    ctx.lineTo(edge - slant, bottom);
    ctx.lineTo(left, bottom);
    ctx.closePath();
  }
  ctx.clip();
}

function drawCobaltMark(ctx, x, y, width) {
  const k = width / 1080, c = COBALT_COLORS;
  ctx.save();
  cobaltPanel(ctx, x, y, 310*k, 67*k, 23*k, c.ink);
  cobaltPanel(ctx, x, y, 51*k, 67*k, 23*k, c.light);
  ctx.font = 'italic 700 ' + 36*k + 'px Arial,sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.white;
  ctx.fillText('852CAMERA', x + 46*k, y + 35*k);
  ctx.restore();
}

function drawCobaltBanner(ctx, box, rows, settings, width, progress) {
  const k = width / 1080, c = COBALT_COLORS;
  const x = box.x, w = box.w, lean = Math.min(35*k,w*.1), inset = Math.min(43*k,w*.13);
  let y = box.y;
  ctx.save();
  if (progress !== undefined && progress < 1) clipCobaltReveal(ctx, box, progress, width);
  ctx.globalAlpha = settings.textOpacity / 100;
  ctx.textBaseline = 'middle';
  ctx.textAlign = settings.textAlign;
  if (settings.accentEnabled) {
    const labelWidth = Math.min(224*k, w*.65);
    cobaltPanel(ctx,x,y-49*k,labelWidth,48*k,15*k,c.ink);
    cobaltPanel(ctx,x,y-49*k,28*k,48*k,15*k,c.light);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = 'italic 900 '+25*k+'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
    ctx.fillStyle = c.white;
    ctx.fillText('客人實拍',x+34*k,y-24*k,labelWidth-48*k);
    ctx.restore();
  }
  for (const row of rows) {
    const height = row.lh * row.lines.length + row.g;
    ctx.font = row.fontSpec;
    const textWidth = Math.max(0, ...row.lines.map(line => {
      const metrics = ctx.measureText(line);
      return Math.max(metrics.width, (metrics.actualBoundingBoxLeft || 0) + (metrics.actualBoundingBoxRight || 0));
    }));
    const panelWidth = Math.min(w, textWidth + inset * 2);
    const panelX = settings.textAlign === 'right' ? x + w - panelWidth :
      settings.textAlign === 'center' ? x + (w - panelWidth) / 2 : x;
    const textX = settings.textAlign === 'center' ? panelX + panelWidth / 2 :
      settings.textAlign === 'right' ? panelX + panelWidth - inset : panelX + inset;
    cobaltPanel(ctx,panelX,y,panelWidth,height,Math.min(lean,height*.45),row.headline?c.blue:c.ink);
    ctx.fillStyle = row.headline ? c.white : settings.textColor;
    row.lines.forEach((line,i) => ctx.fillText(line,textX,y+row.g/2+row.lh*(i+.5),Math.max(1,panelWidth-inset*2)));
    y += height;
  }
  if (settings.accentEnabled) {
    cobaltPanel(ctx,x+10*k,y+7*k,33*k,25*k,12*k,c.light);
    cobaltPanel(ctx,x+37*k,y+7*k,33*k,25*k,12*k,c.light);
  }
  ctx.restore();
}

