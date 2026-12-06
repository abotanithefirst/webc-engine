#!/usr/bin/env node
import fs from 'node:fs';import path from 'node:path';
import {readManifest,install,writePackage,publishPackage,compileFile} from './packages.js';
import {WebCEnvironment} from './vm.js';
const args=process.argv.slice(2),cmd=args.shift()??'help',root=process.cwd();
const save=m=>fs.writeFileSync(path.join(root,'webc.json'),JSON.stringify(m,null,2)+'\n');
const options={locked:args.includes('--locked'),update:args.includes('--update')};
try{switch(cmd){
 case 'init':{if(fs.existsSync('webc.json'))throw Error('webc.json already exists');const name=args[0]??path.basename(root).toLowerCase().replace(/[^a-z0-9_-]/g,'-');if(!/^[a-z][a-z0-9_-]{0,63}$/.test(name))throw Error('Invalid package name');save({name,version:'0.1.0',entry:'main.wc',dependencies:{}});if(!fs.existsSync('main.wc'))fs.writeFileSync('main.wc','#include <wcslib/stdio.h>\nint main(void) { puts("Hello, WebC!"); return 0; }\n');console.log('Initialized '+name);break;}
 case 'add':case 'remove':{const m=readManifest(root),before=fs.readFileSync('webc.json','utf8');if(cmd==='add'){const arg=args[0]??'',i=arg.indexOf('@');const name=i<0?arg:arg.slice(0,i),spec=i<0?args[1]:arg.slice(i+1);if(!/^[a-z][a-z0-9_-]{0,63}$/.test(name)||!spec)throw Error('Usage: kipu add name@1.2.3 OR kipu add name file:../library');Object.defineProperty(m.dependencies,name,{value:spec,enumerable:true,writable:true,configurable:true});}else{if(!Object.hasOwn(m.dependencies,args[0]))throw Error('Dependency not found');delete m.dependencies[args[0]];}save(m);try{await install(root,options);}catch(e){fs.writeFileSync('webc.json',before);throw e;}console.log('Dependencies updated');break;}
 case 'install':{const lock=await install(root,options);console.log(`${Object.keys(lock.packages).length} package(s) installed`);break;}
 case 'list':{const lock=await install(root,{locked:true});for(const [n,e] of Object.entries(lock.packages))console.log(`${n}@${e.version} ${e.source} ${e.sha256.slice(0,12)}`);break;}
 case 'publish':{if(!args[0])throw Error('Usage: kipu publish <registry-directory>');console.log(publishPackage(root,path.resolve(args[0])));break;}
 case 'pack':{const m=readManifest(root),out=args[0]??`${m.name}-${m.version}.wcpkg`;console.log(writePackage(root,out));break;}
 case 'build':case 'run':{const m=readManifest(root),{bytes,stats}=compileFile(path.join(root,m.entry),{root,optimize:!args.includes('--no-opt')});if(cmd==='build'){const i=args.indexOf('-o'),out=i>=0?args[i+1]:path.join('dist',m.name+'.wcb');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,bytes);console.log(`${out}: ${bytes.length} bytes; ${JSON.stringify(stats)}`);}else{const e=new WebCEnvironment({host:{print:(p,s)=>console.log(s)}}),mod=e.load(bytes);const result=await e.invoke(mod,'main');e.stop();if(typeof result==='number')process.exitCode=result&255;}break;}
 case 'help':case '--help':console.log('Kipu — WebC package manager\ninit [name] | add name@version | add name file:../lib | remove name\ninstall [--locked|--update] | list | pack [file] | publish <registry-directory> | build [-o file] | run');break;
 default:throw Error('Unknown command '+cmd);
}}catch(e){console.error('kipu: '+e.message);process.exitCode=1;}
