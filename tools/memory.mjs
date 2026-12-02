import fs from 'node:fs';import {WebCEnvironment} from '../src/vm.js';
if(!global.gc)throw Error('Use node --expose-gc tools/memory.mjs');
const binary=fs.readFileSync(new URL('../web/x86.wcb',import.meta.url)),env=new WebCEnvironment();
const memory=()=>{for(let i=0;i<4;i++)global.gc();const {heapUsed,arrayBuffers}=process.memoryUsage();return heapUsed+arrayBuffers;};
const before=memory();for(let i=0;i<120;i++)env.load(binary);const after=memory();
console.log(JSON.stringify({modules:env.modules.size,retainedBytes:after-before,bytesPerModule:Math.round((after-before)/120)}));
