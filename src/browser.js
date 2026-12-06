import {createShufaHost} from './shufa.js';
import {WebCEnvironment} from './vm.js';
// Page-owned, trusted WCB applications. No shell, panels, styles, or auto-generated UI.
export function createBrowserEnvironment({root,log=(p,s)=>console.log(`[WebC ${p.pid}] ${s}`),update=()=>{},quantum=20000,storagePrefix='webc:',allowJS=false,doc=root?.ownerDocument??globalThis.document,fetcher=globalThis.fetch,jsImports={},wasm=true}={}){
 if(!root||!doc)throw Error('A DOM root and document are required');
 const handles=new Map(),byPid=new Map();let nextHandle=1;
 const own=(p,el)=>{if(!el)return 0;if(handles.size>=4096)throw Error('UI handle limit');const id=nextHandle++,h={pid:p.pid,el,listeners:new Map()};handles.set(id,h);if(!byPid.has(p.pid))byPid.set(p.pid,new Set());byPid.get(p.pid).add(id);return id;};
 const element=(p,id)=>{const h=handles.get(id);if(!h||h.pid!==p.pid)throw Error('Invalid or foreign UI handle');return h;};
 const release=(p,id)=>{const h=element(p,id);for(const [event,listener] of h.listeners)h.el.removeEventListener(event,listener);handles.delete(id);const ids=byPid.get(p.pid);ids.delete(id);if(!ids.size)byPid.delete(p.pid);};
 const cleanup=p=>{for(const id of [...(byPid.get(p.pid)??[])])release(p,id);};
 const clearHandles=()=>{for(const pid of [...byPid.keys()])cleanup({pid});};
 const clear=p=>{clearHandles();root.replaceChildren();};
 const el=(p,id)=>id===0?root:element(p,id).el;
 const on=(p,id,event,msg)=>{const h=element(p,id);if(h.listeners.has(event))h.el.removeEventListener(event,h.listeners.get(event));const listener=()=>env.send(p.pid,msg);h.listeners.set(event,listener);h.el.addEventListener(event,listener);};
 const js=(source,expression=false)=>{if(!allowJS)throw Error('Inline JavaScript is disabled for this page');return new Function('"use strict";\n'+(expression?'return (\n'+source+'\n);':source))();};
 const sync=v=>{if(v&&typeof v.then==='function')throw Error('Inline JavaScript must be synchronous; use js_call for async imports');return v;};
 const str=v=>String(v??'');
 const imported=async(p,name,arg)=>{if(!Object.hasOwn(jsImports,name)||typeof jsImports[name]!=='function')throw Error('Unknown JavaScript import: '+name);return await jsImports[name](arg,{pid:p.pid,signal:p.abort?.signal});};
 const readText=async(response)=>{if(!response.ok)throw Error('HTTP '+response.status);const reader=response.body?.getReader();if(!reader){const text=await response.text();if(new TextEncoder().encode(text).length>1048576)throw Error('Fetch text limit');return text;}const decoder=new TextDecoder();let text='',bytes=0;try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1048576)throw Error('Fetch text limit');text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}finally{await reader.cancel().catch(()=>{});}};
 const request=async(p,method,url,body)=>{if(!fetcher)throw Error('Fetch unavailable');if(!['GET','POST','PUT','PATCH','DELETE','HEAD'].includes(method))throw Error('Unsupported HTTP method');const target=new URL(url,doc.baseURI);if(!['http:','https:'].includes(target.protocol))throw Error('Only HTTP(S) requests are supported');const options={method,credentials:'same-origin',signal:p.abort?.signal};if(method!=='GET'&&method!=='HEAD'){options.body=body;options.headers={'Content-Type':'application/json'};}return readText(await fetcher(target,options));};
 const shufa=createShufaHost((p,id)=>element(p,id).el);
 const env=new WebCEnvironment({quantum,wasm,host:{...shufa.api,print:(p,s)=>log(p,s),onProcess:p=>{if(!env.isAlive(p)){shufa.cleanup(p);cleanup(p);}update();},onTick:()=>update(),
 ui_create(p,tag,text,style){const node=doc.createElement(tag);if(['input','textarea'].includes(tag.toLowerCase()))node.value=text;else node.textContent=text;if(style)node.className=style;root.append(node);return own(p,node);},
 ui_text(p,id,text){el(p,id).textContent=text;},ui_on_click(p,id,msg){on(p,id,'click',msg);},ui_remove(p,id){element(p,id).el.remove();release(p,id);},ui_clear:clear,
 ui_value(p,id){const node=el(p,id);return str(node.value??node.textContent);},ui_set_value(p,id,v){const node=el(p,id);if('value'in node)node.value=v;else node.textContent=v;},
 html_set(p,html){clearHandles();root.innerHTML=html;},html_get(){return root.innerHTML;},html_append(p,html){root.insertAdjacentHTML('beforeend',html);},
 dom_query(p,selector){return own(p,root.querySelector(selector));},dom_query_at(p,selector,n){return own(p,root.querySelectorAll(selector)[n]);},dom_count(p,selector){return root.querySelectorAll(selector).length|0;},
 dom_create(p,tag){return own(p,doc.createElement(tag));},dom_append(p,parent,child){el(p,parent).append(element(p,child).el);},dom_html(p,id,html){el(p,id).innerHTML=html;},
 dom_attr(p,id,name,value){el(p,id).setAttribute(name,value);},dom_get_attr(p,id,name){return el(p,id).getAttribute(name)??'';},dom_style(p,id,name,value){el(p,id).style.setProperty(name,value);},dom_event:on,dom_release:release,dom_text(p,id){return el(p,id).textContent??'';},
 page_title(p,title){doc.title=title;},page_url(){return doc.location?.href??'';},
 js_exec(p,source){sync(js(source));},js_int(p,source){return Number(sync(js(source,true)))|0;},js_string(p,source){return str(sync(js(source,true)));},js_bool(p,source){return Boolean(sync(js(source,true)));},
 async js_call(p,name,arg){return str(await imported(p,name,arg));},
 async js_call_int(p,name,arg){return await imported(p,name,arg);},
 async js_call_bool(p,name,arg){return await imported(p,name,arg);},
 async js_call_void(p,name,arg){await imported(p,name,arg);},
 fetch_text(p,url){return request(p,'GET',url,'');},fetch_request(p,method,url,body){return request(p,method,url,body);},
 dom_class(p,id,name,enabled){el(p,id).classList.toggle(name,enabled);},dom_has_class(p,id,name){return el(p,id).classList.contains(name);},
 dom_checked(p,id){return Boolean(el(p,id).checked);},dom_set_checked(p,id,checked){el(p,id).checked=checked;},
 storageGet(k){try{return localStorage.getItem(storagePrefix+k)??'';}catch{return '';}},storageSet(k,v){try{localStorage.setItem(storagePrefix+k,v);return true;}catch{return false;}}
 }});return env;
}
