// HTML integration: native HTML is left untouched. WCB scripts are explicit, inert data tags.
import {createBrowserEnvironment} from './browser.js';
const LIMIT=16*1024*1024;
export async function fetchBinary(url,fetcher=fetch){const res=await fetcher(url);if(!res.ok)throw Error(`HTTP ${res.status}: ${url}`);if(Number(res.headers.get('content-length'))>LIMIT)throw Error('Binary exceeds 16 MiB');if(!res.body){const bytes=new Uint8Array(await res.arrayBuffer());if(bytes.length>LIMIT)throw Error('Binary exceeds 16 MiB');return bytes;}const reader=res.body.getReader(),chunks=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>LIMIT)throw Error('Binary exceeds 16 MiB');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}const out=new Uint8Array(size);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}return out;}
export async function bootPage({doc=document,root=doc.body,allowJS=false,jsImports={},fetcher=fetch,log,quantum,wasm=true}={}){
 const env=createBrowserEnvironment({root,doc,allowJS,jsImports,fetcher,log,quantum,wasm});
 // Load/register all WCB modules before starting any, so cross-module launch is deterministic.
 const entries=[];
 for(const tag of doc.querySelectorAll('script[type="application/webc"]')){
  const src=tag.getAttribute('src');if(!src)throw Error('WebC script requires a compiled .wcb src');
  const bytes=await fetchBinary(new URL(src,doc.baseURI),fetcher),module=env.load(bytes),assets={};
  const name=tag.getAttribute('data-name');
  if(tag.hasAttribute('data-assets')){const spec=JSON.parse(tag.getAttribute('data-assets'));if(!spec||typeof spec!=='object'||Array.isArray(spec))throw Error('data-assets must be a JSON object');let total=0;for(const [key,url] of Object.entries(spec)){if(typeof url!=='string')throw Error('Invalid asset URL');const data=await fetchBinary(new URL(url,doc.baseURI),fetcher);total+=data.length;if(total>LIMIT)throw Error('Assets exceed 16 MiB');Object.defineProperty(assets,key,{value:data,enumerable:true});}}
  if(name)env.register(name,module,assets);
  entries.push({tag,module,assets});
 }
 for(const {tag,module,assets} of entries)if(!tag.hasAttribute('data-library'))env.launch(module,assets);
 env.start();return env;
}
