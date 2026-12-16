'use strict';
// Both preview and export use the same geometry, in output pixels.
function drawBlue(ctx,s,assets,size,opts,bounds,custom,begin,end) {
  const {w,h}=size, reel=s.ratio==='reel', safe=getSafeArea(s,w,h);
  const unit=Math.min((safe ? safe.w-.075*w : w*1000/1080)/1000,h/540);
  const left=(safe ? safe.x+safe.w/2 : w/2)-500*unit;
  const right=left+1000*unit, top=safe ? safe.y+8*unit : 40*unit;
  const bottom=safe ? safe.y+safe.h-.092*w : h-40*unit;
  const map=assets.map && s.mapEnabled ? assets.map : null;
  const mw=map ? 249*unit*s.mapSize/22 : 0;
  const mh=map ? Math.min(mw*1.3,Math.max(220*unit,(mw-14*unit)*map.height/map.width+16*unit)) : 0;
  const p=clamp(opts.cobaltProgress??1,0,1);
  const white='#ffffff',sky='#83cdff',sub='#deebff';
  function rect(x,y,b,d,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,b,d,r);ctx.fill();
  }
  function layer(id,position,b,d,paint) {
    const box=bounds[id]=custom(id,position.endsWith('right')?right-b:left,position.startsWith('top')?top:bottom-d,b,d);
    begin(id); ctx.save(); applyAccessoryPop(ctx,box,p);
    ctx.translate(box.x,box.y); paint();ctx.restore();end();
  }
  if(assets.logo && s.logoEnabled) {
    const logo=assets.logo,side=unit*s.logoSize*134/12;
    const f=side/Math.max(logo.width,logo.height);
    layer('logo',s.logoPosition,side,side,()=>{
      if(logo.dataset?.brand) rect(0,0,side,side,0,'#112e58');
      ctx.drawImage(logo,(side-logo.width*f)/2,(side-logo.height*f)/2,logo.width*f,logo.height*f);
    });
  }
  const [title,camera,lens,venue,seat,note]=[s.eventName,s.camera,s.lens,s.venue,s.seating,s.optionalText].map(t=>t.trim());
  const equipment=lens||camera, place=seat||venue, details=equipment||place;
  if(title||details||note) {
    const header=!!title||!details, height=(header?68:0)+(details?152:0)+(note?46:0);
    const gap=26*unit, span=right-left-(map?mw+gap:0);
    const width=span, factor=Math.min(unit*s.fontScale,width/535,(bottom-top)/height);
    const offset=map&&s.mapPosition==='bottom-left'?mw+gap:0;
    const b=bounds.text=custom('text',left+offset,bottom-height*factor,width,height*factor);
    begin('text');ctx.save();ctx.translate(b.x,b.y);
    ctx.beginPath();ctx.rect(0,0,b.w*p,b.h);ctx.clip();
    ctx.scale(factor,factor);
    const W=b.w/factor, split=W*.485;
    ctx.beginPath();ctx.roundRect(0,0,W,height,9);ctx.clip();
    rect(0,0,W,height,0,'#08172f');
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    const font=(n,weight=700)=>{ctx.font=weight+' '+n+'px "Segoe UI","Noto Sans HK","PingFang HK",sans-serif'};
    function write(str,x,y,n,max,color=white,weight=700) {
      font(n,weight);
      const fit=Math.min(1,max/Math.max(1,ctx.measureText(str).width));
      ctx.save();
      ctx.translate(x,y-n*.35*(1-fit));
      ctx.scale(fit,fit);
      ctx.fillStyle=color;
      ctx.fillText(str,0,0);
      ctx.restore();
    }
    if(header) {
      rect(0,0,W,68,0,'#2455f5');
      const event=title.match(/^(\[.+?\])\s+(.+站)$/);
      font(44);
      const showBadge=!!event||ctx.measureText(title).width<=W-175;
      if(event) {
        write(event[1],20,49,44,W*.38);
        write(event[2],W*.425,47,32,W*.35);
      } else {
        const room=W-(showBadge?175:40);
        font(44);
        const size=Math.min(44,44*room/Math.max(1,ctx.measureText(title).width));
        if(size>=23) {
          write(title,20,34+size*.34,size,room);
        } else {
          font(27);
          // Prefer balanced lines at word boundaries without distorting glyphs.
          const chars=Array.from(title);
          let best=Infinity, pair=[title,''];
          for(let i=1;i<chars.length;i++) {
            const a=chars.slice(0,i).join('').trim(), b=chars.slice(i).join('').trim();
            if (/[《「【（(“‘\[]$/.test(a)||/^[》」】）)”，。！？、’\]]/.test(b)) continue;
            const penalty=/[A-Za-z0-9]/.test(chars[i-1])&&/[A-Za-z0-9]/.test(chars[i]) ? room : 0;
            const score=Math.max(ctx.measureText(a).width,ctx.measureText(b).width)+penalty;
            if(score<best) {best=score;pair=[a,b];}
          }
          write(pair[0],20,28,27,room);
          write(pair[1],20,59,27,room);
        }
      }
      if(showBadge) write('客人回圖',W-128,44,26,108);
    }
    function metric(value,label,x,space) {
      const y=header?68:0;
      const pieces=value.match(/^(\d+(?:\.\d+)?)(mm)$/i)||value.match(/^(\w+)\s*(區)\s*[·| ]*\s*(\w+)\s*(行)$/);
      const baseline=y+(label?90:106);
      if(pieces) {
        const runs=pieces.slice(1).map((t,i)=>{
          const n=i%2 ? (i===1&&pieces.length===3?40:32) : 84;
          font(n);return {t,n,width:ctx.measureText(t).width};
        });
        const total=runs.reduce((a,r)=>a+r.width,0)+(runs.length===2?6:32);
        const fit=Math.min(1,space/total);
        ctx.save();ctx.translate(x,baseline-30*(1-fit));ctx.scale(fit,fit);
        let at=0;
        runs.forEach((r,i)=>{write(r.t,at,0,r.n,r.width+1,i%2?sky:white);at+=r.width+(i===1?20:6)});
        ctx.restore();
      } else {
        font(64);const n=clamp(64*space/Math.max(1,ctx.measureText(value).width),30,64);
        write(value,x,baseline-(64-n)*.38,n,space);
      }
      if(label) write(label,x,y+133,29,space,sub,650);
    }
    if(equipment&&place) rect(split,yOffset()+21,2,111,0,'#355174');
    function yOffset(){return header?68:0}
    if(equipment) metric(equipment,lens?camera:'',22,(place?split:W)-44);
    if(place) metric(place,seat?venue:'',equipment?split+27:22,(equipment?W-split:W)-48);
    if(note) write(note,22,height-13,26,W-44,sub,600);
    ctx.restore();end();
  }
  if(map) layer('map',s.mapPosition,mw,mh,()=>{
    const u=mw/249,scale=Math.min((mw-14*u)/map.width,(mh-14*u)/map.height);
    const iw=map.width*scale,ih=map.height*scale,dx=(mw-iw)/2,dy=(mh-ih)/2;
    rect(0,0,mw,mh,6*u,white);ctx.drawImage(map,dx,dy,iw,ih);
    ctx.strokeStyle='#3484ff';ctx.lineWidth=6*u;
    for(const a of [0,mw]) for(const b of [0,mh]) {
      ctx.beginPath();ctx.moveTo(a+(a?-22:22)*u,b);ctx.lineTo(a,b);ctx.lineTo(a,b+(b?-22:22)*u);ctx.stroke();
    }
    if(s.pin) {
      ctx.translate(dx+iw*s.pin.x,dy+ih*s.pin.y);ctx.scale(u,u);
      if(dy+ih*s.pin.y<40*u)ctx.rotate(Math.PI);
      const marker=new Path2D('M0 3C-4 -3 -16 -12 -16 -22A16 16 0 0 1 16 -22C16 -12 4 -3 0 3Z');
      ctx.fillStyle='#ff374f';ctx.fill(marker);ctx.strokeStyle=white;ctx.lineWidth=3;ctx.stroke(marker);
      rect(-5,-27,10,10,5,white);
    }
  });
}
