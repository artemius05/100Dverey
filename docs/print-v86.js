function v84PrintStyles(doc){
 const base=[],printing=[];
 function visit(rules){for(const rule of rules){
  if(rule.type===4){
   const media=rule.conditionText||rule.media.mediaText;
   if(/^print\s*$/i.test(media))printing.push([...rule.cssRules].map(x=>x.cssText).join('\n'));
  }else if(rule.type!==6&&rule.type!==3)base.push(rule.cssText);
 }}
 for(const sheet of doc.styleSheets){try{visit(sheet.cssRules);}catch{}}
 return {base:base.join('\n'),printing:printing.join('\n')};
}
function v84CollectPrintable(source,kind){
 const box=document.createElement('div');
 const push=node=>{if(node)box.append(node.cloneNode(true));};
 if(kind==='interior'){
  const tag=source.querySelector('.price-tag');
  if(!tag)throw Error('Цінник не знайдено.');
  const wrap=document.createElement('div');
  wrap.className='print-sheet';
  wrap.append(tag.cloneNode(true));
  box.append(wrap);
  return box;
 }
 if(kind==='interior-batch'){
  const sheets=source.querySelectorAll('.print-sheet,.sheet');
  if(!sheets.length)throw Error('Немає цінників для друку.');
  sheets.forEach(push);
  return box;
 }
 const sheets=source.querySelectorAll('.sheet,.print-sheet');
 if(sheets.length){sheets.forEach(push);return box;}
 push(source);
 return box;
}
function v84PrintSource(doc,selector,kind){
 try{
  const source=doc.querySelector(selector);
  if(!source)throw Error('Макет для друку не знайдено.');
  const printable=v84CollectPrintable(source,kind);
  printable.querySelectorAll('[aria-hidden="true"]').forEach(n=>n.removeAttribute('aria-hidden'));
  printable.querySelectorAll('.measuring').forEach(n=>n.classList.remove('measuring'));
  if(!printable.querySelector('.price-tag')&&!printable.querySelector('.sheet'))throw Error('Немає цінників для друку.');
  const {base,printing}=v84PrintStyles(doc),batch=kind==='interior-batch';
  const landscape=kind==='entrance'||(batch&&!printable.querySelector('.print-sheet.four'));
  const width=landscape?(kind==='entrance'?289:283):(batch?196:194);
  const margin=kind==='entrance'?4:batch?7:8;
  const title=kind==='entrance'?'Цінники · вхідні двері':kind==='hardware'?'Цінники · фурнітура':'Цінники · міжкімнатні двері';
  v84OpenPrint({title,body:printable.innerHTML,base,printing,width,margin,landscape,batch});
 }catch(e){alert('Не вдалося підготувати друк: '+e.message);}
}
function v84PrintQuote(content){
 const doc=new DOMParser().parseFromString(content,'text/html');
 const base=[...doc.querySelectorAll('style')].map(x=>x.textContent).join('\n');
 v84OpenPrint({title:'Розрахунок вартості',body:doc.body.innerHTML,base,printing:'',width:186,margin:12,landscape:false,batch:false});
}
function v84BindPrintWindow(win){
 try{
  const doc=win.document;
  const paper=doc.getElementById('v84Paper');
  const view=doc.getElementById('v84Viewport');
  if(!paper||!view)return;
  const fit=()=>{
   paper.style.zoom='1';
   const contentWidth=paper.scrollWidth||paper.offsetWidth||1;
   const free=Math.max(320,view.clientWidth-24);
   paper.style.zoom=String(Math.min(1,Math.max(.4,free/contentWidth)));
  };
  fit();
  win.addEventListener('resize',fit);
  const printBtn=doc.getElementById('v84PrintNow');
  const closeBtn=doc.getElementById('v84Close');
  if(printBtn)printBtn.onclick=()=>win.print();
  if(closeBtn)closeBtn.onclick=()=>win.close();
 }catch{}
}
function v84OpenPrint({title,body,base,printing,width,margin,landscape,batch}){
 const css=(base+'\n@media print{'+printing+'}\n@media screen{'+printing+'}').replace(/<\/style/gi,'<\\/style');
 const page=landscape?'landscape':'portrait';
 const docOut=window.open('','_blank');
 if(docOut){
  const d=docOut.document;
  d.open();
  d.write('<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title></head><body class="'+(batch?'batch-print':'')+'"><div id="v84Toolbar"><strong>'+title+'</strong><button type="button" id="v84PrintNow">Друкувати</button><button type="button" id="v84Close">Закрити перегляд</button><small>Оберіть принтер у системному вікні. На iPhone можна також скористатися меню «Поділитися» → «Друк». Формат A4, масштаб 100% (якщо доступно).</small></div><div id="v84Viewport"><div id="v84Paper"></div></div></body></html>');
  d.close();
  const style=d.createElement('style');
  style.textContent=css+
   '\n@page{size:A4 '+page+';margin:'+margin+'mm}'+
   '\nhtml,body{min-width:0!important;max-width:none!important;width:auto!important;height:auto!important;min-height:0!important;display:block!important;position:static!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important;color:#111!important;page:auto!important;}'+
   '\n#v84Paper,#v84Paper *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}'+
   '\n#v84Paper{display:block!important;width:'+width+'mm!important;max-width:none!important;min-width:0!important;margin:0 auto!important;padding:0!important;position:static!important;overflow:visible!important;page:auto!important;box-sizing:border-box!important;background:#fff!important}'+
   '\n#v84Paper .print-sheet,#v84Paper .sheet{page:auto!important;margin:0 auto 10px!important;display:block!important}'+
   '\n#v84Paper .print-sheet:last-child,#v84Paper .sheet:last-child{margin-bottom:0!important}'+
   '\n#v84Paper .print-area,#v84Paper #batchPrintArea,#v84Paper .preview-area{display:block!important;visibility:visible!important;position:static!important;margin:0!important;padding:0!important;overflow:visible!important;min-height:0!important;height:auto!important;width:100%!important;max-width:none!important;background:#fff!important;border:0!important;box-shadow:none!important}'+
   '\n#v84Paper .app-shell,#v84Paper .app-navigation,#v84Paper .page-header,#v84Paper .toolbar,#v84Paper .panel-header{display:none!important}'+
   '\n@media screen{html,body{background:#edf3f2!important}body{padding:0!important}#v84Toolbar{display:flex!important;position:sticky!important;top:0;z-index:100;flex-wrap:wrap;align-items:center;gap:9px;padding:12px max(12px,env(safe-area-inset-right)) 12px max(12px,env(safe-area-inset-left));background:#173c44;color:#fff;font:14px system-ui;box-shadow:0 2px 10px #0002}#v84Toolbar strong{flex:1 1 100%;font-size:15px}#v84Toolbar button{flex:1 1 140px;border:0;border-radius:9px;min-height:46px;padding:10px;color:#fff;background:#137b65;font:700 16px system-ui;cursor:pointer}#v84Toolbar button:last-of-type{background:#365861}#v84Toolbar small{flex:1 1 100%;line-height:1.4;color:#e1eeeb}#v84Viewport{width:100%;max-width:1200px;margin:0 auto;box-sizing:border-box;padding:12px 6px 24px;overflow:auto!important;display:flex;justify-content:center;align-items:flex-start}#v84Paper{background:#fff!important;padding:0!important;box-shadow:0 2px 12px #0002;border-radius:8px}body.batch-print #v84Paper{border-radius:0}}'+
   '\n@media print{#v84Toolbar{display:none!important}#v84Viewport{display:block!important;margin:0!important;padding:0!important;overflow:visible!important;width:auto!important;height:auto!important}#v84Paper{zoom:1!important;transform:none!important;box-shadow:none!important;border-radius:0!important;width:'+width+'mm!important;margin:0!important}#v84Paper .print-sheet,#v84Paper .sheet{margin:0!important}}';
  d.head.appendChild(style);
  d.getElementById('v84Paper').innerHTML=body;
  try{docOut.opener=null;}catch{}
  v84BindPrintWindow(docOut);
  return;
 }
 const old=document.getElementById('v84PrintFallback');
 if(old)old.close();
 const dialog=document.createElement('dialog');
 dialog.id='v84PrintFallback';
 dialog.style.cssText='width:min(420px,90vw);border:1px solid #b7ccca;border-radius:12px;padding:20px;color:#173c44;background:white';
 const note=document.createElement('p');
 note.textContent='Браузер заблокував нову вкладку. Дозвольте відкривати нові вкладки для сайту і повторіть друк.';
 const close=document.createElement('button');
 close.type='button';
 close.textContent='Закрити';
 close.onclick=()=>dialog.close();
 dialog.append(note,close);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
}
