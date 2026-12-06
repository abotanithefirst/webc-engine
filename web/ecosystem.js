import {bootPage} from '/src/page.js';
try {
 const env=await bootPage({jsImports:{double:async value=>Number(value)*2}});
 const {module}=env.moduleNames.get('ecosystem');
 document.querySelector('#js-output').textContent=await env.invoke(module,'greet',[' browser ']);
 window.webc=env;
} catch(e) { document.querySelector('#js-output').textContent='ERROR: '+e.message; }
