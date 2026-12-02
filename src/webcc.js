#!/usr/bin/env node
import fs from 'node:fs';
import {compile} from './compiler.js';
import {loadModule,disassemble} from './format.js';
const args=process.argv.slice(2);try{if(!args.length||args.includes('--help')){console.log('webcc input.wc [-o output.wcb] [--no-opt] [--disassemble]\nwebcc --dump input.wcb');process.exit(0);}if(args[0]==='--dump'){console.log(disassemble(loadModule(fs.readFileSync(args[1]))));}else{const input=args[0],i=args.indexOf('-o'),output=i>=0?args[i+1]:input.replace(/(?:\.wc)?$/,'.wcb');const {bytes,stats}=compile(fs.readFileSync(input,'utf8'),{optimize:!args.includes('--no-opt')});fs.writeFileSync(output,bytes);console.log(`${output}: ${bytes.length} bytes; ${JSON.stringify(stats)}`);if(args.includes('--disassemble'))console.log(disassemble(loadModule(bytes)));}}catch(e){console.error(`webcc: ${e.message}`);process.exitCode=1;}
