/* Printing: top-level user gesture, isolated layout, local PDF fallback. */
(function(){
'use strict';
let current=null;
const mm=96/25.4;
function rulesFor(doc){
 const base=[],print=[];
 for(const sheet of doc.styleSheets){try{for(const r of sheet.cssRules){
  if(r.type===4){if(/^print\s*$/i.test(r.conditionText||r.media.mediaText))print.push(...Array.from(r.cssRules).filter(x=>x.type===1).map(x=>x.cssText));}
  else if(r.type===1)base.push(r.cssText);
 }}catch{}}
 return base.concat(print).join('\n').replace(/:root\b/g,'html');
}
function cloneContent(source,kind){
 let node;
 if(kind==='interior'){node=document.createElement('div');node.className='preview-area';const tag=source.querySelector('.price-tag');if(!tag)throw Error('Цінник не знайдено.');node.append(tag.cloneNode(true));}
 else node=source.cloneNode(true);
 node.removeAttribute('aria-hidden');node.removeAttribute('hidden');node.classList.remove('measuring');
 if(!node.querySelector('.price-tag'))throw Error('Немає цінників для друку.');
 return node;
}
function printSource(doc,selector,kind){
 try{const source=doc.querySelector(selector);if(!source)throw Error('Макет не знайдено.');const node=cloneContent(source,kind);
 const batch=kind==='interior-batch',landscape=kind==='entrance'||(batch&&!node.querySelector('.print-sheet.four'));
 open({kind,node,css:rulesFor(doc),batch,landscape,margin:kind==='entrance'?4:batch?7:8,title:kind==='entrance'?'Цінники · вхідні двері':kind==='hardware'?'Цінники · фурнітура':'Цінники · міжкімнатні двері'});
 }catch(e){alert('Не вдалося підготувати друк: '+e.message);}
}
function printQuote(content){const d=new DOMParser().parseFromString(content,'text/html'),node=document.createElement('div');node.className='door-quote';node.append(...Array.from(d.body.children).map(x=>x.cloneNode(true)));open({kind:'quote',node,css:Array.from(d.querySelectorAll('style')).map(s=>s.textContent).join('\n'),batch:false,landscape:false,margin:12,title:'Розрахунок вартості'});}
function element(doc,name,cls,text){const e=doc.createElement(name);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function close(){if(!current)return;const s=current;current=null;window.removeEventListener('resize',s.fit);document.removeEventListener('keydown',s.key);s.host.remove();document.documentElement.classList.remove('door-print-active');for(const el of s.inerted)el.inert=false;if(s.url)URL.revokeObjectURL(s.url);s.focus?.focus({preventScroll:true});}
function open(job){
 close();const doc=document,host=element(doc,'div');host.id='doorPrintHost';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label',job.title);
 const pageW=job.landscape?297:210,pageH=job.landscape?210:297,w=pageW-2*job.margin,h=pageH-2*job.margin;
 const globalStyle=element(doc,'style');globalStyle.textContent=`@media screen{html.door-print-active,html.door-print-active>body{overflow:hidden!important}#doorPrintHost{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-height:none!important;max-width:none!important;z-index:2147483000!important;overflow:auto!important;display:block!important;background:#edf3f2!important;overscroll-behavior:contain;box-sizing:border-box!important;}}@page{size:A4 ${job.landscape?'landscape':'portrait'};margin:${job.margin}mm}@page door-output{size:A4 ${job.landscape?'landscape':'portrait'};margin:${job.margin}mm}@media print{html.door-print-active,html.door-print-active>body{display:block!important;position:static!important;min-height:0!important;height:auto!important;width:auto!important;max-width:none!important;min-width:0!important;max-height:none!important;overflow:visible!important;padding:0!important;margin:0!important;background:#fff!important;page:door-output!important;transform:none!important}html.door-print-active>body>:not(#doorPrintHost){display:none!important}html.door-print-active #doorPrintHost{display:block!important;position:static!important;inset:auto!important;overflow:visible!important;height:auto!important;min-height:0!important;width:auto!important;max-width:none!important;margin:0!important;padding:0!important;page:door-output!important;transform:none!important;background:#fff!important;}}`;
 host.append(globalStyle);const shadow=host.attachShadow({mode:'open'});
 const skin=element(doc,'style');skin.textContent=`:host{font:14px system-ui,sans-serif;color:#17353c} .door-print-toolbar{position:sticky;top:0;z-index:10;background:#173c44;color:#fff;padding:12px max(12px,env(safe-area-inset-right)) 12px max(12px,env(safe-area-inset-left));display:flex;gap:8px;align-items:center;flex-wrap:wrap;box-sizing:border-box;box-shadow:0 2px 10px #0002}.door-print-toolbar strong{font:700 17px system-ui;flex:1 1 100%}.door-print-toolbar button,.door-print-toolbar a{display:inline-flex;align-items:center;justify-content:center;flex:1 1 110px;min-height:46px;border:0;border-radius:9px;padding:8px 12px;font:700 14px system-ui;color:#fff;background:#176d5c;text-decoration:none;cursor:pointer;box-sizing:border-box;text-align:center}.door-print-toolbar .secondary{background:#365861}.door-print-toolbar button:disabled{opacity:.6;cursor:wait}.door-print-toolbar [hidden]{display:none!important}.door-print-status{flex:1 1 100%;font:12px/1.4 system-ui;color:#e1eeeb;overflow-wrap:anywhere}.door-print-stage{padding:12px 6px 32px;overflow:hidden;box-sizing:border-box;display:flex;justify-content:center}.door-print-sized{position:relative;flex:none}.door-print-paper{width:${w}mm;transform-origin:top left;position:absolute;top:0;left:0;background:white;box-shadow:0 2px 12px #0002;box-sizing:border-box;}@media print{.door-print-toolbar{display:none!important}.door-print-stage,.door-print-sized,.door-print-paper{display:block!important;position:static!important;width:auto!important;height:auto!important;max-height:none!important;overflow:visible!important;padding:0!important;margin:0!important;transform:none!important;box-shadow:none!important;background:#fff!important;page:door-output!important}.door-print-paper{width:${w}mm!important;}}`;
 const bar=element(doc,'div','door-print-toolbar');const title=element(doc,'strong','',job.title);const print=element(doc,'button','','Друкувати'),pdf=element(doc,'button','','Створити PDF'),share=element(doc,'button','','Поділитися PDF'),download=element(doc,'a','secondary','Завантажити PDF'),openPdf=element(doc,'a','secondary','Відкрити PDF'),back=element(doc,'button','secondary','Назад');const status=element(doc,'div','door-print-status','Друк відкриває системне вікно. Якщо на телефоні воно не з’явиться — створіть PDF, потім відкрийте або поділіться ним. Формат A4, масштаб 100%.');status.setAttribute('role','status');share.hidden=download.hidden=openPdf.hidden=true;openPdf.target='_blank';openPdf.rel='noopener';for(const b of [print,pdf,share,back])b.type='button';const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);if(ios){bar.append(title,pdf,print,share,openPdf,download,back,status);status.textContent='Для iPhone: створіть PDF і натисніть «Поділитися PDF» → «Друк». Звичайний друк також доступний.';}else bar.append(title,print,pdf,share,openPdf,download,back,status);
 const stage=element(doc,'div','door-print-stage'),sized=element(doc,'div','door-print-sized'),paper=element(doc,'div','door-print-paper');stage.append(sized);sized.append(paper);shadow.append(skin,bar,stage);
 // A second shadow root isolates the original tag/quote styles from the toolbar.
 const contentHost=element(doc,'div');paper.append(contentHost);const inner=contentHost.attachShadow({mode:'open'}),styles=element(doc,'style');styles.textContent=job.css+`\nhtml,body{display:block!important;position:static!important;width:auto!important;min-width:0!important;max-width:none!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;margin:0!important;padding:0!important;background:#fff!important;transform:none!important;page:auto!important}html{font-size:16px}body{box-sizing:border-box!important;}body,body *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body .preview-area{position:static!important;top:auto!important;width:100%!important;max-width:none!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;margin:0!important;padding:0!important;background:#fff!important;border:0!important;box-shadow:none!important;}body #batchPrintArea,body .print-area{display:block!important;visibility:visible!important;position:static!important;overflow:visible!important;margin:0!important;padding:0!important;}body .print-sheet,body .sheet{page:auto!important;}body .price-tag{box-shadow:none!important;}body .door-quote{display:flow-root;}body:not(.batch-print) .preview-area>.price-tag{flex:none!important;max-width:none!important;}`;
 const html=element(doc,'html'),body=element(doc,'body',job.batch?'batch-print':'');html.append(body);body.append(job.node);inner.append(styles,html);
 const focus=doc.activeElement,inerted=Array.from(doc.body.children).filter(e=>!e.inert&&e.tagName!=='SCRIPT'&&e.tagName!=='STYLE');doc.documentElement.classList.add('door-print-active');doc.body.append(host);for(const e of inerted)e.inert=true;
 fitInteriorTags(body,job);
 const fit=()=>{const rawW=w*mm;const scale=Math.min(1,Math.max(.05,(host.clientWidth-16)/rawW));paper.style.transform=`scale(${scale})`;sized.style.width=rawW*scale+'px';sized.style.height=Math.max(1,paper.offsetHeight*scale)+'px';};
 const key=e=>{if(e.key==='Escape'){e.preventDefault();close();}};
 const s={job,host,shadow,inner,body,paper,fit,key,inerted,focus,w,h,pageW,pageH,url:null,file:null};current=s;window.addEventListener('resize',fit);doc.addEventListener('keydown',key);fit();back.onclick=close;print.onclick=()=>{try{window.focus();window.print();}catch(e){status.textContent='Друк недоступний: '+e.message+'. Створіть PDF.';}};
 pdf.onclick=()=>{if(current!==s)return;pdf.disabled=true;status.textContent='Готуємо PDF на цьому пристрої…';setTimeout(()=>{if(current!==s)return;try{const blob=makePdf(s);if(s.url)URL.revokeObjectURL(s.url);s.url=URL.createObjectURL(blob);s.file=new File([blob],job.kind==='quote'?'100-DVEREY-rozrahunok.pdf':'100-DVEREY-cinnyky.pdf',{type:'application/pdf'});download.href=s.url;download.download=s.file.name;download.hidden=false;openPdf.href=s.url;openPdf.hidden=false;let canShare=false;try{canShare=!!(navigator.share&&navigator.canShare?.({files:[s.file]}));}catch{}share.hidden=!canShare;status.textContent=share.hidden?'PDF готовий. Завантажте його та відкрийте у програмі для PDF, щоб надрукувати.':'PDF готовий. Натисніть «Поділитися PDF» і виберіть «Друк» або «Зберегти у Файли».';pdf.textContent='Створити PDF знову';}catch(e){status.textContent='Не вдалося створити PDF: '+e.message;}finally{pdf.disabled=false;}},30);};
 share.onclick=async()=>{try{if(s.file)await navigator.share({files:[s.file]});}catch(e){if(e.name!=='AbortError')status.textContent='Не вдалося відкрити системне меню. Скористайтесь «Завантажити PDF».';}};
 print.focus({preventScroll:true});
}
// Fit overflowing interior contents within the fixed physical tag dimensions.
function fitInteriorTags(body,job){
 if(job.kind!=='interior'&&job.kind!=='interior-batch')return;
 for(const tag of body.querySelectorAll('.price-tag')){
  const footer=tag.querySelector('.tag-shop-footer');if(!footer)continue;
  const fits=()=>{const r=tag.getBoundingClientRect(),f=footer.getBoundingClientRect();return f.bottom<=r.bottom-(parseFloat(getComputedStyle(tag).borderBottomWidth)||0)+1&&tag.scrollHeight<=tag.clientHeight+1;};
  if(fits())continue;
  if(job.batch){const k=parseFloat(getComputedStyle(tag).getPropertyValue('--k'))||.8;for(const factor of [.96,.92,.88,.84,.80,.76,.72,.68,.64,.60,.56,.52,.48]){tag.style.setProperty('--k',String(k*factor));if(fits())break;}}
  else{for(const factor of [.96,.92,.88,.84,.8,.76,.72,.68,.64,.6]){for(const e of tag.children)e.style.zoom=String(factor);if(fits())break;}}
 }
}
// The fallback PDF uses the already laid-out print document. Local canvas only;
// no CDN, no new tab, no customer data is transmitted or saved to the database.
function visible(el,cs){return cs.display!=='none'&&cs.visibility!=='hidden'&&Number(cs.opacity)!==0;}
function solid(color){return color&&color!=='transparent'&&!/^rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(color);}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));else ctx.rect(x,y,w,h);}
function textNode(ctx,n,cs){
 const text=n.nodeValue;if(!text||!text.trim()||!solid(cs.color))return;
 const parent=n.parentElement;if(!parent)return;
 const range=document.createRange(),parts=[];let offset=0,line=null;
 // A Range tracks the browser's actual line breaks and individual glyph runs.
 const segments=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('uk',{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text);
 for(const ch of segments){range.setStart(n,offset);offset+=ch.length;range.setEnd(n,offset);const r=range.getBoundingClientRect();if(r.width<.05||r.height<.1)continue;
  if(line&&Math.abs(line.y-r.top)<.8&&r.left>=line.right-2&&r.left-line.right<5){line.text+=ch;line.right=r.right;line.h=Math.max(line.h,r.height);}else{line={text:ch,x:r.left,y:r.top,right:r.right,h:r.height};parts.push(line);}
 }
 ctx.fillStyle=cs.color;ctx.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 let zoom=1;for(let e=parent;e&&e.nodeType===1;e=e.parentElement){const z=parseFloat(getComputedStyle(e).zoom);if(Number.isFinite(z)&&z>0)zoom*=z;}const size=(parseFloat(cs.fontSize)||12)*zoom;ctx.font=`${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
 for(const l of parts){let t=l.text;if(cs.textTransform==='uppercase')t=t.toLocaleUpperCase('uk');else if(cs.textTransform==='lowercase')t=t.toLocaleLowerCase('uk');else if(cs.textTransform==='capitalize')t=t.replace(/(^|\s)\S/g,m=>m.toLocaleUpperCase('uk'));
  const m=ctx.measureText(t),asc=m.fontBoundingBoxAscent||size*.8,desc=m.fontBoundingBoxDescent||size*.2;const baseline=l.y+(l.h-asc-desc)/2+asc;const width=l.right-l.x;
  if(m.width>0&&width>0){ctx.save();ctx.translate(l.x,baseline);ctx.scale(width/m.width,1);ctx.fillText(t,0,0);ctx.restore();}
 }
}
function paint(ctx,el){
 const cs=getComputedStyle(el);if(!visible(el,cs))return;const r=el.getBoundingClientRect();if(r.width<=0||r.height<=0)return;const x=r.left,y=r.top,w=r.width,h=r.height,rad=parseFloat(cs.borderTopLeftRadius)||0;
 ctx.save();
 if(solid(cs.backgroundColor)){ctx.fillStyle=cs.backgroundColor;rounded(ctx,x,y,w,h,rad);ctx.fill();}
 // Draw each edge, including dashed price separators and table borders.
 const edges=[['Top',x,y,x+w,y],['Right',x+w,y,x+w,y+h],['Bottom',x,y+h,x+w,y+h],['Left',x,y,x,y+h]];
 for(const [side,x1,y1,x2,y2] of edges){const b=parseFloat(cs['border'+side+'Width'])||0,style=cs['border'+side+'Style'],color=cs['border'+side+'Color'];if(!b||style==='none'||!solid(color))continue;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=b;ctx.setLineDash(style==='dashed'?[b*3,b*2]:style==='dotted'?[b,b*2]:[]);ctx.beginPath();let dx=side==='Right'?-b/2:side==='Left'?b/2:0,dy=side==='Bottom'?-b/2:side==='Top'?b/2:0;ctx.moveTo(x1+dx,y1+dy);ctx.lineTo(x2+dx,y2+dy);ctx.stroke();ctx.restore();}
 if(/hidden|clip/.test(cs.overflowX+' '+cs.overflowY)){rounded(ctx,x,y,w,h,rad);ctx.clip();}
 for(const n of el.childNodes){if(n.nodeType===1)paint(ctx,n);else if(n.nodeType===3)textNode(ctx,n,cs);}
 ctx.restore();
}
function makePdf(s){
 const {paper,body,job,w,h,pageW,pageH}=s;const old=paper.style.transform;paper.style.transform='none';
 try{const root=body.getBoundingClientRect(),maxH=h*mm;let pages=[];
 const sheets=Array.from(body.querySelectorAll(job.batch?'.print-sheet':job.kind==='entrance'||job.kind==='hardware'?'.sheet':'.door-print-never'));
 if(sheets.length)pages=sheets.map(el=>({el,x:root.left,y:el.getBoundingClientRect().top,height:Math.min(maxH,el.getBoundingClientRect().height)}));
 else {const contentH=Math.max(body.scrollHeight,body.getBoundingClientRect().height);let start=0;
  const boundaries=Array.from(body.querySelectorAll('.door-quote tr,.door-quote header,.door-quote footer,.door-quote>p')).map(e=>e.getBoundingClientRect().bottom-root.top).filter(n=>n>0).sort((a,b)=>a-b);
  while(start<contentH-.5){let end=Math.min(contentH,start+maxH);if(end<contentH){const cut=boundaries.filter(n=>n>start+30&&n<=end).pop();if(cut)end=cut;}pages.push({el:body,x:root.left,y:root.top+start,height:end-start});start=end;}
 }
 if(!pages.length)throw Error('Немає сторінок.');if(pages.length>50)throw Error('Занадто багато сторінок — розділіть друк на частини.');
 const images=[];for(const p of pages){const canvas=document.createElement('canvas'),density=3;canvas.width=Math.round(pageW*mm*density);canvas.height=Math.round(pageH*mm*density);const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas недоступний.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.scale(density,density);ctx.translate(job.margin*mm,job.margin*mm);ctx.beginPath();ctx.rect(0,0,w*mm,p.height);ctx.clip();ctx.translate(-p.x,-p.y);paint(ctx,p.el);const data=canvas.toDataURL('image/jpeg',.96).split(',')[1];if(!data)throw Error('Не вдалося сформувати зображення.');const raw=atob(data),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));images.push({bytes,width:canvas.width,height:canvas.height});canvas.width=canvas.height=1;}
 return pdfImages(images,pageW*72/25.4,pageH*72/25.4);
 }finally{paper.style.transform=old;s.fit();}
}
function pdfImages(images,w,h){
 const enc=new TextEncoder(),chunks=[],offsets=[0];let length=0;
 const put=v=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length;};
 const obj=(n,head,bytes,tail='')=>{offsets[n]=length;put(`${n} 0 obj\n${head}`);if(bytes)put(bytes);put(`${tail}\nendobj\n`);};
 put('%PDF-1.4\n% door-print\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`);
 images.forEach((im,i)=>{const p=3+i*3,c=p+1,img=p+2;const stream=`q\n${w.toFixed(4)} 0 0 ${h.toFixed(4)} 0 0 cm\n/Im0 Do\nQ\n`;obj(p,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w.toFixed(4)} ${h.toFixed(4)}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${c} 0 R >>`);obj(c,`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream`);obj(img,`<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream');});
 const xref=length;put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);for(let i=1;i<offsets.length;i++)put(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);put(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});
}
window.v84PrintSource=printSource;window.v84PrintQuote=printQuote;
})();
