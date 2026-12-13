// The release builder supplies the SHA-256 of each file and a unique build ID.
const files={"tour.js?v=a32b0048393844d0":"oysASDk4RNDxzaX1G5W7tv1rAU4D6cH7lv/46aiJFq8=","manifest.webmanifest":"ZoJEuD8vZwrZROdEw0981CYRWd2LwU13YOP5Qp9Xx1o=","icon-180.png":"ZP5CeTObRd9QzfhpBfuKFaQxjUc4u4bp7JTGpGr9wSg=","icon-192.png":"lns3g8/Ivf9cO+tUaPmlyFzFUcehON8u+9mcwVKWA2g=","icon-512.png":"9bw1vR9JDTL88WLB4r9V/OLYFT3KwAc0X7EE+v9npno=","index.html":"Pj4LkANAhsejSKnlEuZmeocaf7DnlcW2sA2c5Ug4Sps="}, version='713662bf18a6f19f';
const prefix='binjiangfu-tour-v1-', name=prefix+version;
const root=new URL(self.registration.scope);
const url=path=>new URL(path,root).href;
const home=url('index.html');
const assets=new Set(Object.keys(files).map(url));

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  try{
    await Promise.all(Object.entries(files).map(async([path,hash])=>{
      const response=await fetch(url(path),{
        cache:path.startsWith('tour.js?')?'force-cache':'reload',
        integrity:'sha256-'+hash
      });
      if(!response.ok||response.redirected)throw Error('Incomplete download: '+path);
      await cache.put(url(path),response);
    }));
  }catch(error){
    await caches.delete(name);
    throw error;
  }
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
  }
})()));

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const target=new URL(request.url);
  if(target.origin!==root.origin)return;
  const page=request.mode==='navigate'&&[root.pathname,new URL(home).pathname].includes(target.pathname);
  const key=page?home:target.href;
  if(!assets.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    const hit=await cache.match(key);
    if(hit)return hit;
    const path=key.slice(root.href.length);
    const fresh=await fetch(key,{integrity:'sha256-'+files[path],cache:'reload'});
    if(fresh.ok)await cache.put(key,fresh.clone());
    return fresh;
  })());
});

self.addEventListener('message',event=>{
  if(event.data==='activate')event.waitUntil(self.skipWaiting());
  if(event.data==='status')event.waitUntil((async()=>{
    const cache=await caches.open(name);
    const keys=new Set((await cache.keys()).map(request=>request.url));
    event.ports[0]?.postMessage({ready:[...assets].every(key=>keys.has(key)),version});
  })());
});
