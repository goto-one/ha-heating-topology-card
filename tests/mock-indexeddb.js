// Storage API test double for environments that forbid navigating to an origin.
// Real IndexedDB is exercised by analysis_browser_test.py without --mock-storage.
(() => {
 const stores=new Map();
 Object.defineProperty(window,'indexedDB',{configurable:true,value:{open(name){
  const request={};setTimeout(()=>{
   const fresh=!stores.has(name);if(fresh)stores.set(name,new Map());const map=stores.get(name);
   request.result={objectStoreNames:{contains:k=>map.has(k)},createObjectStore(k){map.set(k,new Map());},close(){},transaction(k,mode){
    const data=map.get(k),tx={};let pending=0,timer;
    function queue(fn){const req={};pending++;clearTimeout(timer);setTimeout(()=>{try{req.result=fn();req.onsuccess?.();}catch(e){req.error=e;tx.error=e;req.onerror?.();tx.onerror?.();}finally{pending--;if(!pending)timer=setTimeout(()=>tx.oncomplete?.(),0);}},0);return req;}
    tx.objectStore=()=>({get:key=>queue(()=>structuredClone(data.get(key))),put:(value,key)=>queue(()=>{if(mode!=='readwrite')throw Error('readonly');data.set(key,structuredClone(value));return key;})});return tx;
   }};
   if(fresh)request.onupgradeneeded?.();request.onsuccess?.();
  },0);return request;
 }}});
})();
