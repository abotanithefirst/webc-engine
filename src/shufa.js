import {shufaBytes} from './native-binaries.js';
let compiled;
const dim=n=>Number.isInteger(n)&&n>=1&&n<=2048;
const coord=n=>Math.max(-1000000,Math.min(1000000,n|0));
export const rgba=(r,g,b,a=255)=>((r&255)<<24)|((g&255)<<16)|((b&255)<<8)|(a&255);
export class ShufaSurface {
 static available(){try{compiled??=new WebAssembly.Module(shufaBytes());return true;}catch{return false;}}
 constructor(canvas,width,height){if(!dim(width)||!dim(height))throw Error('Shufa dimensions must be 1–2048');if(!canvas||typeof canvas.getContext!=='function')throw Error('Shufa needs a canvas element');if(!ShufaSurface.available())throw Error('Shufa WebAssembly unavailable');const ctx=canvas.getContext('2d');if(!ctx)throw Error('Shufa canvas has no 2D context');this.canvas=canvas;this.ctx=ctx;this.width=width;this.height=height;this.w=new WebAssembly.Instance(compiled).exports;const base=this.w.pixels(),size=width*height*4,need=Math.ceil((base+size)/65536),have=this.w.memory.buffer.byteLength/65536;if(need>have)this.w.memory.grow(need-have);this.w.setup(width,height);this.pixels=new Uint8ClampedArray(this.w.memory.buffer,base,size);canvas.width=width;canvas.height=height;this.image=ctx.createImageData(width,height);this.dirty=true;}
 clear(c){this.w.clear(c);this.dirty=true;}
 pixel(x,y,c){this.w.pixel(coord(x),coord(y),c);this.dirty=true;}
 rect(x,y,w,h,c){this.w.rect(coord(x),coord(y),coord(w),coord(h),c);this.dirty=true;}
 line(x,y,x2,y2,c){this.w.line(coord(x),coord(y),coord(x2),coord(y2),c);this.dirty=true;}
 triangle(ax,ay,bx,by,cx,cy,c){this.w.triangle(coord(ax),coord(ay),coord(bx),coord(by),coord(cx),coord(cy),c);this.dirty=true;}
 circle(x,y,r,c){if(r<0)return;this.w.circle(coord(x),coord(y),Math.min(1000000,r|0),c);this.dirty=true;}
 present(){if(!this.dirty)return;this.image.data.set(this.pixels);this.ctx.putImageData(this.image,0,0);this.dirty=false;}
 destroy(){this.w=null;this.pixels=null;this.image=null;this.ctx=null;this.canvas=null;}
}
// Optional browser capability. No surface or WASM instance until shufa_create.
export function createShufaHost(resolveCanvas){const surfaces=new Map();let next=1,bytes=0;const maxBytes=32*1024*1024;
 const get=(p,id)=>{const x=surfaces.get(id);if(!x||x.pid!==p.pid)throw Error('Invalid or foreign Shufa handle');return x.surface;};
 const destroy=(p,id)=>{const s=get(p,id);bytes-=s.width*s.height*4;s.destroy();surfaces.delete(id);};
 const api={shufa_available:()=>ShufaSurface.available(),shufa_rgba:(p,...args)=>rgba(...args),shufa_create(p,handle,w,h){if(!dim(w)||!dim(h)||surfaces.size>=16||bytes+w*h*4>maxBytes)throw Error('Shufa surface limit');const canvas=resolveCanvas(p,handle);for(const x of surfaces.values())if(x.surface.canvas===canvas)throw Error('Canvas already has a Shufa surface');const surface=new ShufaSurface(canvas,w,h),id=next++;surfaces.set(id,{pid:p.pid,surface});bytes+=w*h*4;return id;},shufa_destroy:destroy};
 for(const method of ['clear','pixel','rect','line','triangle','circle','present'])api['shufa_'+method]=(p,id,...args)=>get(p,id)[method](...args);
 return {api,cleanup(p){for(const [id,x] of surfaces)if(x.pid===p.pid)destroy(p,id);}};
}
