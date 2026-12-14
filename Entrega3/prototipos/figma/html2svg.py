"""Convierte los bocetos HTML en SVG con capas editables para Figma.

Cada caja con fondo o borde pasa a ser un rectángulo, cada línea de texto
un texto real (fuente Inter) y cada elemento con contenido propio un grupo
con nombre. Uso: python html2svg.py <carpeta_html> <carpeta_salida>
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

JS = r"""
() => {
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const r2 = n => Math.round(n*100)/100;
function col(c){ // devuelve [hex, alpha] o null
  const m = c.match(/rgba?\(([^)]+)\)/); if(!m) return null;
  const p = m[1].split(',').map(s=>parseFloat(s));
  const a = p.length>3 ? p[3] : 1; if(a===0) return null;
  const h = '#'+p.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  return [h,a];
}
const fillAttr = (c,op) => `fill="${c[0]}"` + (c[1]*op<1 ? ` fill-opacity="${r2(c[1]*op)}"` : '');
const strokeAttr = (c,op) => `stroke="${c[0]}"` + (c[1]*op<1 ? ` stroke-opacity="${r2(c[1]*op)}"` : '');
let nameCount = {};
function nameOf(el){
  let n = el.id || (el.className && typeof el.className==='string' ? el.className.replace('__np','').trim().split(/\s+/).filter(Boolean).join('.') : '') || el.tagName.toLowerCase();
  const t = (el.innerText||'').trim().split('\n')[0].slice(0,28);
  if(t) n += ' · ' + t;
  return esc(n);
}
function boxSvg(el, cs, op){
  const b = el.getBoundingClientRect(); if(b.width<0.5||b.height<0.5) return '';
  let out = '';
  const rx = parseFloat(cs.borderTopLeftRadius)||0;
  const rr = Math.min(rx, b.width/2, b.height/2);
  const bg = col(cs.backgroundColor);
  const sides = ['Top','Right','Bottom','Left'].map(s=>({w:parseFloat(cs['border'+s+'Width'])||0, st:cs['border'+s+'Style'], c:col(cs['border'+s+'Color'])}));
  const vis = s => s.w>0 && s.st!=='none' && s.st!=='hidden' && s.c;
  const collapse = (el.tagName==='TD'||el.tagName==='TH') && getComputedStyle(el.closest('table')).borderCollapse==='collapse';
  if(collapse){ // en tablas con bordes colapsados, cada borde es una línea centrada en el borde de la celda
    let o = bg ? `<rect x="${r2(b.left)}" y="${r2(b.top)}" width="${r2(b.width)}" height="${r2(b.height)}" ${fillAttr(bg,op)}/>` : '';
    const E=[[b.left,b.top,b.right,b.top],[b.right,b.top,b.right,b.bottom],[b.left,b.bottom,b.right,b.bottom],[b.left,b.top,b.left,b.bottom]];
    sides.forEach((s,i)=>{ if(!vis(s)) return; const e=E[i];
      o += `<line x1="${r2(e[0])}" y1="${r2(e[1])}" x2="${r2(e[2])}" y2="${r2(e[3])}" ${strokeAttr(s.c,op)} stroke-width="${s.w}"`+(s.st==='dashed'?` stroke-dasharray="${r2(s.w*3)} ${r2(s.w*2)}"`:'')+'/>'; });
    return o;
  }
  const same = sides.every(s=>vis(s)) && sides.every(s=>s.w===sides[0].w && s.st===sides[0].st && s.c[0]===sides[0].c[0]);
  if(bg || same){
    let a = `<rect x="${r2(b.left)}" y="${r2(b.top)}" width="${r2(b.width)}" height="${r2(b.height)}"` + (rr? ` rx="${r2(rr)}"`:'');
    a += bg ? ' '+fillAttr(bg,op) : ' fill="none"';
    if(same){
      const s = sides[0], w = s.w;
      // borde interior: rectángulo desplazado medio grosor
      if(bg){ out += a + '/>'; a = `<rect x="${r2(b.left+w/2)}" y="${r2(b.top+w/2)}" width="${r2(b.width-w)}" height="${r2(b.height-w)}"` + (rr? ` rx="${r2(Math.max(rr-w/2,0))}"`:'') + ' fill="none"'; }
      else a = `<rect x="${r2(b.left+w/2)}" y="${r2(b.top+w/2)}" width="${r2(b.width-w)}" height="${r2(b.height-w)}"` + (rr? ` rx="${r2(Math.max(rr-w/2,0))}"`:'') + ' fill="none"';
      a += ` ${strokeAttr(s.c,op)} stroke-width="${w}"` + (s.st==='dashed'?` stroke-dasharray="${r2(w*3)} ${r2(w*2)}"`: s.st==='dotted'?` stroke-dasharray="${w} ${w}"`:'');
    }
    out += a + '/>';
  }
  const bi = cs.backgroundImage||'';
  if(bi.startsWith('radial-gradient')){ // botón de radio marcado
    const cm = bi.match(/rgba?\([^)]+\)/); const c0 = cm? col(cm[0]) : ['#333333',1];
    const pm = bi.match(/(\d+(?:\.\d+)?)%/); const pct = pm? parseFloat(pm[1])/100 : 0.45;
    const R = Math.hypot(b.width/2,b.height/2)*pct;
    out += `<circle cx="${r2(b.left+b.width/2)}" cy="${r2(b.top+b.height/2)}" r="${r2(R)}" ${fillAttr(c0,op)}/>`;
  }
  if(!same){
    sides.forEach((s,i)=>{ if(!vis(s)) return;
      const w=s.w; let x,y,W,H;
      if(i===0){x=b.left;y=b.top;W=b.width;H=w}
      if(i===1){x=b.right-w;y=b.top;W=w;H=b.height}
      if(i===2){x=b.left;y=b.bottom-w;W=b.width;H=w}
      if(i===3){x=b.left;y=b.top;W=w;H=b.height}
      if(s.st==='dashed'||s.st==='dotted'){
        const horiz = (i%2===0);
        const x1 = horiz? x : x+w/2, y1 = horiz? y+w/2 : y, x2 = horiz? x+W : x+w/2, y2 = horiz? y+w/2 : y+H;
        out += `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" ${strokeAttr(s.c,op)} stroke-width="${w}" stroke-dasharray="${s.st==='dashed'?r2(w*3)+' '+r2(w*2):w+' '+w}"/>`;
      } else out += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(W)}" height="${r2(H)}" ${fillAttr(s.c,op)}/>`;
    });
  }
  return out;
}
function textSvg(node, cs, op){
  const raw = node.nodeValue; if(!raw.trim()) return '';
  const fs = parseFloat(cs.fontSize), fw = cs.fontWeight;
  const c = col(cs.color) || ['#000000',1];
  const tt = cs.textTransform;
  const ls = parseFloat(cs.letterSpacing)||0;
  const under = (cs.textDecorationLine||'').includes('underline');
  const fstyle = cs.fontStyle==='italic' ? ' font-style="italic"' : '';
  // agrupar palabras por línea
  const re = /\S+/g; let m; const words=[];
  const rng = document.createRange();
  while((m=re.exec(raw))){
    rng.setStart(node,m.index); rng.setEnd(node,m.index+m[0].length);
    const rs = [...rng.getClientRects()].filter(r=>r.width>0); if(!rs.length) continue;
    if(rs.length===1){ const r=rs[0]; words.push({t:m[0], x:r.left, top:r.top, right:r.right, h:r.height}); continue; }
    // la palabra se parte entre líneas (p. ej. en un guion): trocear por caracteres
    let seg=null;
    for(let i=0;i<m[0].length;i++){
      rng.setStart(node,m.index+i); rng.setEnd(node,m.index+i+1);
      const r=[...rng.getClientRects()].filter(r=>r.width>0)[0]; if(!r) continue;
      if(seg && Math.abs(seg.top-r.top)<fs*0.5){ seg.t+=m[0][i]; seg.right=r.right; }
      else { if(seg) words.push(seg); seg={t:m[0][i], x:r.left, top:r.top, right:r.right, h:r.height}; }
    }
    if(seg) words.push(seg);
  }
  const lines=[];
  for(const w of words){
    const L = lines.find(l=>Math.abs(l.top-w.top)<fs*0.5);
    if(L){L.ws.push(w)} else lines.push({top:w.top, ws:[w]});
  }
  let out='';
  for(const L of lines){
    L.ws.sort((a,b)=>a.x-b.x);
    let txt = L.ws.map(w=>w.t).join(' ');
    if(tt==='uppercase') txt = txt.toUpperCase();
    const x = L.ws[0].x, right = L.ws[L.ws.length-1].right;
    const h = L.ws[0].h;
    const base = L.top + (h - fs*1.2109375)/2 + fs*0.96875;
    out += `<text x="${r2(x)}" y="${r2(base)}" font-family="Inter" font-size="${fs}" font-weight="${fw}"${fstyle} ${fillAttr(c,op)}` + (ls? ` letter-spacing="${r2(ls)}"`:'') + ` xml:space="preserve">${esc(txt)}</text>`;
    if(under) out += `<rect x="${r2(x)}" y="${r2(base+fs*0.12)}" width="${r2(right-x)}" height="${r2(Math.max(fs/13,1))}" ${fillAttr(c,op)}/>`;
  }
  return out;
}
function walk(el, opParent){
  const cs = getComputedStyle(el);
  if(cs.display==='none' || cs.visibility==='hidden') return '';
  const op = opParent * parseFloat(cs.opacity);
  if(op===0) return '';
  const own = boxSvg(el, cs, op);
  let inner='';
  for(const ch of el.childNodes){
    if(ch.nodeType===3) inner += textSvg(ch, cs, op);
    else if(ch.nodeType===1) inner += walk(ch, op);
  }
  const body = own + inner;
  if(!body) return '';
  const nChildren = (own?1:0) + (inner? (inner.match(/<(rect|text|line|circle|g)\b/g)||[]).length:0);
  if(nChildren>1 && el!==document.body) return `<g id="${nameOf(el)}">${body}</g>`;
  return body;
}
// materializar ::before y ::after como elementos reales para poder exportarlos
(function(){
  const st=document.createElement('style'); st.textContent='.__np::before,.__np::after{content:none!important}'; document.head.appendChild(st);
  const props=['color','float','position','left','top','right','bottom','width','height','borderRadius','backgroundColor','display','fontSize','fontWeight','marginLeft','marginRight'];
  const todo=[];
  for(const el of document.body.querySelectorAll('*')){
    for(const ps of ['::before','::after']){
      const cs=getComputedStyle(el,ps); const c=cs.content;
      if(!c||c==='none'||c==='normal') continue;
      const span=document.createElement('span');
      let txt=c.replace(/^["']|["']$/g,'');
      span.textContent=txt; span.setAttribute('data-pseudo',ps);
      for(const p of props) span.style[p]=cs[p];
      if(cs.position!=='absolute' && cs.display==='block') span.style.display='block';
      if(cs.position!=='absolute' && cs.display==='inline') span.style.display='inline';
      todo.push([el,ps,span]);
    }
  }
  for(const [el,ps,span] of todo){ if(ps==='::before') el.insertBefore(span,el.firstChild); else el.appendChild(span); el.classList.add('__np'); }
})();
const W = Math.max(document.documentElement.scrollWidth, window.innerWidth);
const H = Math.max(document.documentElement.scrollHeight, window.innerHeight);
const bodyBg = col(getComputedStyle(document.body).backgroundColor) || ['#ffffff',1];
const content = walk(document.body, 1);
return {W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect id="fondo" x="0" y="0" width="${W}" height="${H}" fill="${bodyBg[0]}"/>${content}</svg>`};
}
"""

def main(src, dst):
    src, dst = pathlib.Path(src), pathlib.Path(dst)
    dst.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for f in sorted(src.glob("*.html")):
            movil = "movil" in f.stem
            pg = b.new_page(viewport={"width": 430 if movil else 1280, "height": 561 if movil else 800})
            pg.goto(f.resolve().as_uri())
            pg.wait_for_timeout(150)
            r = pg.evaluate(JS)
            (dst / (f.stem + ".svg")).write_text(r["svg"], encoding="utf-8")
            pg.screenshot(path=str(dst / (f.stem + "_ref.png")))
            print(f.stem, r["W"], r["H"])
            pg.close()
        b.close()

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
