import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('dist/prevencion-web/browser');
async function walk(dir){let out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);out.push(...(e.isDirectory()?await walk(p):[p]));}return out}
const assets=(await walk(root)).filter(p=>!p.endsWith('.map')&&!p.endsWith('sw.js')).map(p=>'/'+path.relative(root,p).replaceAll('\\','/'));
const version='m2-angular-'+Date.now();
const sw=`const CACHE=${JSON.stringify(version)},ASSETS=${JSON.stringify(assets)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('m2-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const api=/^\\/api\\/(territorios|guias|mochila|contexto|avisos|enfen|mapas|centros|cortes|dengue|config|geometria)(\\/|$)/.test(u.pathname)||u.pathname.startsWith('/api/v1/prevencion/');
 if(api){e.respondWith(fetch(e.request).then(async r=>{if(!r.ok)throw Error('API no disponible');const c=await caches.open(CACHE);await c.put(e.request,r.clone());return r}).catch(async()=>{const r=await caches.match(e.request);if(!r)return new Response(JSON.stringify({error:'Sin copia local disponible'}),{status:503,headers:{'Content-Type':'application/json'}});const h=new Headers(r.headers);h.set('X-M2-Cache','offline');return new Response(await r.arrayBuffer(),{status:200,headers:h})}));return;}
 if(e.request.mode==='navigate'&&u.pathname.startsWith('/prevencion')){e.respondWith(fetch(e.request).catch(()=>caches.match('/index.html')));return;}
 if(ASSETS.includes(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});`;
await fs.mkdir(path.join(root,'prevencion'),{recursive:true});await fs.writeFile(path.join(root,'prevencion/sw.js'),sw);
console.log('Copia offline generada: Angular, fuentes locales, guías y mochila; alcance /prevencion/.');
