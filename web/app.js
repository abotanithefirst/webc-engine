import {bootPage} from '/src/page.js';
// No runtime GUI. The page author explicitly opts into inline JS if desired.
const allowJS=document.querySelector('meta[name="webc-inline-js"]')?.content==='allow';
bootPage({allowJS}).then(env=>{window.webc=env;}).catch(error=>console.error('WebC startup:',error));
