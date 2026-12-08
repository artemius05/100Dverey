'use strict';importScripts('./pwa-assets.js');
const VERSION='109',base=self.registration.scope,SHELL='100dverey-shell:'+base+':v109',LIBS='door-libs-v31.1';
const files=['index.html','cloud-config.js','offline-store.js','pwa-assets.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','print-v86.js'];
const urls=new Set(files.map(x=>new URL(x,base).href));
// Stage the complete release before it can replace the active worker.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const entries=await Promise.all(files.map(async name=>{const url=new URL(name,base).href;const r=await fetch(new Request(url,{cache:'no-store'}));if(!r.ok)throw Error('Release incomplete: '+name);if(name==='index.html'&&!(await r.clone().text()).includes('<meta name="door-app-version" content="'+VERSION+'">'))throw Error('Release versions do not match');return [url,r];}));
 const c=await caches.open(SHELL);await Promise.all(entries.map(([url,r])=>c.put(url,r))); // no skipWaiting here
})()));
self.addEventListener('message',e=>{if(e.data?.type==='DOOR_ACTIVATE_UPDATE'&&e.source?.url?.startsWith(base))e.waitUntil(self.skipWaiting());});
self.addEventListener('activate',e=>e.waitUntil((async()=>{// Do not remove caches from other deployments on the same origin, or from the previous running release.
 await self.clients.claim();})()));
// A running release reads one consistent shell, never a mixture of deployment versions.
async function shell(req){const c=await caches.open(SHELL);const canonical=req.mode==='navigate'?new URL('index.html',base).href:req.url;return (await c.match(canonical))||new Response('Файли програми недоступні. Підключіться до інтернету та перевірте оновлення.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
async function library(name){const c=await caches.open(LIBS),key=new URL('vendor/'+name,base).href;const old=await c.match(key);if(old)return old;const r=await fetch(DOOR_ASSETS[name],{mode:'cors',credentials:'omit',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(60000)}:{})});if(!r.ok)throw Error('HTTP '+r.status);const body=await r.arrayBuffer();if(!body.byteLength)throw Error('empty');const type=name.endsWith('.js')?'text/javascript':name.endsWith('.wasm')?'application/wasm':'application/octet-stream';const response=new Response(body,{headers:{'Content-Type':type,'Cache-Control':'public,max-age=31536000'}});await c.put(key,response.clone());return response}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const url=new URL(r.url);if(url.origin!==self.location.origin)return;const path=url.href.startsWith(base)?url.href.slice(base.length):'';if(path.startsWith('vendor/')){const name=url.pathname.slice(new URL('vendor/',base).pathname.length);if(Object.hasOwn(DOOR_ASSETS,name))e.respondWith(library(name).catch(()=>new Response('Offline library missing',{status:503})));return}if(urls.has(url.href)||(r.mode==='navigate'&&url.href.startsWith(base)&&(url.pathname===new URL(base).pathname||url.pathname===new URL('index.html',base).pathname)))e.respondWith(shell(r))});
