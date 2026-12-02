// Headless UI host for the same compiled WebC emulator. No x86 instructions here.
import fs from 'node:fs';
import {WebCEnvironment} from './vm.js';
const diskPath=process.argv[2]??new URL('../web/x86-demo.img',import.meta.url);
try{
 const disk=new Uint8Array(fs.readFileSync(diskPath));
 const code=fs.readFileSync(new URL('../web/x86.wcb',import.meta.url));
 let handle=0;
 const env=new WebCEnvironment({quantum:10000,maxSliceMs:20,host:{ui_create:()=>++handle,ui_text:()=>{},print:(p,s)=>console.log(s)}});
 const pid=env.launch(env.load(code),{disk});
 const advance=()=>{env.tick();if(env.activeCount())setImmediate(advance);else{const p=env.processes.get(pid);if(p.error)console.error(p.error);process.exitCode=p.exitCode===null||p.exitCode<0?1:p.exitCode;}};
 advance();
}catch(e){console.error(e.message);process.exitCode=1;}
