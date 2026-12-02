import {OP} from './format.js';
import {numericBytes} from './native-binaries.js';
let compiled;
const supported=f=>f.ret!=='string'&&f.locals.every(t=>t!=='string')&&!f.ops.some(op=>op===OP.HOST||op===OP.SCONST||op===OP.CONCAT);
// A conservative closed call graph. Nothing with host effects can enter native code.
export function prepareNumeric(m){
 const eligible=m.functions.map(supported), reverse=m.functions.map(()=>[]), queue=[];
 let count=0;
 for(const [id,f] of m.functions.entries()){count+=f.ops.length;if(!eligible[id])queue.push(id);for(let i=0;i<f.ops.length;i++)if(f.ops[i]===OP.CALL)reverse[f.a[i]].push(id);}
 if(count>1048576)return;
 for(let i=0;i<queue.length;i++)for(const caller of reverse[queue[i]])if(eligible[caller]){eligible[caller]=false;queue.push(caller);}
 const hot=[];for(const [id,f] of m.functions.entries())if(eligible[id]){f.numericId=id;f.numericHot=f.ops.length>=128||f.ops.some((op,i)=>(op===OP.JMP||op===OP.JZ)&&f.a[i]<=i);if(f.numericHot)hot.push(id);}
 for(let i=0;i<hot.length;i++)for(const caller of reverse[hot[i]])if(eligible[caller]&&!m.functions[caller].numericHot){m.functions[caller].numericHot=true;hot.push(caller);}
}
export class NumericEngine {
 constructor(){compiled??=new WebAssembly.Module(numericBytes());this.w=new WebAssembly.Instance(compiled).exports;const mem=this.w.memory.buffer;this.code=new Int32Array(mem,this.w.code_ptr(),1048576*3);this.fun=new Int32Array(mem,this.w.fun_ptr(),4096*4);this.frames=new Int32Array(mem,this.w.frames_ptr(),256*4);this.values=new Int32Array(mem,this.w.values_ptr(),256*5120);this.state=new Int32Array(mem,this.w.state_ptr(),6);this.module=null;this.resident=null;}
 load(m){if(this.module===m)return;let offset=0;for(const [id,f] of m.functions.entries()){this.fun.set([offset,f.ops.length,f.args.length,f.locals.length],id*4);if(f.numericId!==undefined)for(let i=0;i<f.ops.length;i++){const k=(offset+i)*3;this.code[k]=f.ops[i];this.code[k+1]=f.a[i];this.code[k+2]=f.b[i];}offset+=f.ops.length;}this.module=m;}
 save(){const t=this.resident;if(!t)return;const nf=this.state[0]*4,nv=this.state[1];t.state??=new Int32Array(6);t.state.set(this.state);if(!t.frames||t.frames.length<nf)t.frames=new Int32Array(nf);if(!t.values||t.values.length<nv)t.values=new Int32Array(nv);t.frames.set(this.frames.subarray(0,nf));t.values.set(this.values.subarray(0,nv));}
 activate(m,fr,limit){if(this.resident===fr.native)return;this.save();this.load(m);const t=fr.native;if(t.state){this.state.set(t.state);this.frames.set(t.frames.subarray(0,this.state[0]*4));this.values.set(t.values.subarray(0,this.state[1]));}else{for(let i=0;i<fr.f.args.length;i++)this.values[i]=Number(fr.locals[i]);this.w.begin(fr.f.numericId,limit);}this.resident=t;}
 run(m,fr,limit,budget){fr.native??={};this.activate(m,fr,limit);const status=this.w.run(budget);const count=this.state[2],value=this.state[3],fault=this.state[4];if(status!==0)this.resident=null;return {status,count,value,fault};}
 release(fr){if(fr.native&&this.resident===fr.native)this.resident=null;fr.native=null;}
 forget(m){if(this.module===m)this.module=null;}
}
