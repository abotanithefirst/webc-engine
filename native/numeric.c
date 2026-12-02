/* Verified numeric WCB interpreter. No imports or host access. */
#include <stdint.h>
typedef uint32_t U; typedef int32_t I;
#define MAX_CODE 1048576
#define MAX_FUN 4096
#define MAX_FRAMES 256
#define MAX_VALUES (MAX_FRAMES*5120)
typedef struct { I op,a,b; } Ins;
typedef struct { U offset, length, argc, locals; } Fun;
typedef struct { U fid,pc,base,sp; } Frame;
static Ins code[MAX_CODE]; static Fun fun[MAX_FUN];
static Frame frames[MAX_FRAMES]; static I values[MAX_VALUES];
/* depth, used slots, executed count, return value, fault, frame limit */
static I state[6];
#define EXPORT __attribute__((visibility("default")))
EXPORT U code_ptr(void){return (U)(uintptr_t)code;}
EXPORT U fun_ptr(void){return (U)(uintptr_t)fun;}
EXPORT U frames_ptr(void){return (U)(uintptr_t)frames;}
EXPORT U values_ptr(void){return (U)(uintptr_t)values;}
EXPORT U state_ptr(void){return (U)(uintptr_t)state;}
EXPORT void begin(U fid,U limit){Fun f=fun[fid]; frames[0]=(Frame){fid,0,0,f.locals}; for(U i=f.argc;i<f.locals;i++)values[i]=0;state[0]=1;state[1]=f.locals;state[2]=state[3]=state[4]=0;state[5]=limit;}
#define PUSH(x) values[sp++]=(x)
#define POP() values[--sp]
#define BIN(expr) do{I y=POP(); I x=values[sp-1]; values[sp-1]=(expr);}while(0)
EXPORT I run(U budget){U depth=state[0],done=0;I status=0;
 while(done<budget && depth){Frame *fr=&frames[depth-1];Fun f=fun[fr->fid];U pc=fr->pc,sp=fr->sp,base=fr->base;
  while(done<budget){if(pc>=f.length){state[4]=4;status=-1;goto save;}Ins in=code[f.offset+pc++];done++;I a=in.a,b=in.b;switch(in.op){
   case 0:break;case 1:case 3:case 28:PUSH(a);break;case 4:PUSH(values[base+a]);break;case 5:values[base+a]=POP();break;case 6:sp--;break;
   case 7:BIN((I)((U)x+(U)y));break;case 8:BIN((I)((U)x-(U)y));break;case 9:BIN((I)((U)x*(U)y));break;
   case 10:case 11:{I y=POP(),x=values[sp-1];if(!y){state[4]=in.op==10?1:2;status=-1;goto save;}values[sp-1]=(x==INT32_MIN&&y==-1)?(in.op==10?INT32_MIN:0):(in.op==10?x/y:x%y);break;}
   case 12:values[sp-1]=(I)(0u-(U)values[sp-1]);break;case 13:values[sp-1]=!values[sp-1];break;
   case 14:BIN(x==y);break;case 15:BIN(x!=y);break;case 16:BIN(x<y);break;case 17:BIN(x<=y);break;case 18:BIN(x>y);break;case 19:BIN(x>=y);break;
   case 20:pc=a;break;case 21:if(!POP())pc=a;break;
   case 22:{if(depth>=(U)state[5]){state[4]=3;status=-1;goto save;}Fun callee=fun[a];sp-=callee.argc;fr->pc=pc;fr->sp=sp;for(U i=callee.argc;i<callee.locals;i++)values[sp+i]=0;frames[depth++]=(Frame){(U)a,0,sp,sp+callee.locals};goto next;}
   case 24:case 25:{I v=in.op==25?POP():0;depth--;if(!depth){state[3]=v;status=1;goto end;}Frame *caller=&frames[depth-1];if(in.op==25)values[caller->sp++]=v;goto next;}
   case 26:case 29:values[base+a]=(I)((U)values[base+a]+(U)b);break;
   case 30:BIN(x&y);break;case 31:BIN(x|y);break;case 32:BIN(x^y);break;case 33:BIN((I)((U)x<<(y&31)));break;case 34:BIN(x>>(y&31));break;case 35:BIN((I)((U)x>>(y&31)));break;case 36:values[sp-1]=~values[sp-1];break;
   default:state[4]=4;status=-1;goto save;
  }}
 save: fr->pc=pc;fr->sp=sp;break;
 next: ;
 }
 end:state[0]=depth;state[1]=depth?frames[depth-1].sp:0;state[2]=done;return status;
}
