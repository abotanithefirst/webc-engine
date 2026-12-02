/* Shufa: clipped, integer, RGBA8 software rasterizer. No browser imports. */
#include <stdint.h>
#include <stddef.h>
typedef int32_t I; typedef uint32_t U; typedef int64_t L;
extern unsigned char __heap_base;
static I W,H;
#define EXPORT __attribute__((visibility("default")))
EXPORT U pixels(void){return (U)(uintptr_t)&__heap_base;}
static U *buf(void){return (U *)(uintptr_t)pixels();}
EXPORT void setup(I w,I h){W=w;H=h;}
static I min(I a,I b){return a<b?a:b;}static I max(I a,I b){return a>b?a:b;}
static U rgba(U c){return __builtin_bswap32(c);}
static void span(I y,I a,I b,U c){if(y<0||y>=H)return;a=max(a,0);b=min(b,W);if(a>=b)return;U *p=buf()+y*W+a;for(I i=a;i<b;i++)*p++=c;}
EXPORT void clear(U c){c=rgba(c);U *p=buf();for(I i=0;i<W*H;i++)p[i]=c;}
EXPORT void pixel(I x,I y,U c){if(x>=0&&x<W&&y>=0&&y<H)buf()[y*W+x]=rgba(c);}
EXPORT void rect(I x,I y,I w,I h,U c){if(w<=0||h<=0)return;I a=max(0,y),b=(I)min(H,(I)((L)y+h>INT32_MAX?INT32_MAX:(L)y+h));L end=(L)x+w;I right=end>INT32_MAX?INT32_MAX:(I)end;c=rgba(c);for(I i=a;i<b;i++)span(i,x,right,c);}
static int code(I x,I y){return (x<0?1:x>=W?2:0)|(y<0?4:y>=H?8:0);}
EXPORT void line(I x,I y,I x2,I y2,U c){/* caller bounds coordinates to +/- 1e6 */
 for(int k=0;k<12;k++){int a=code(x,y),b=code(x2,y2);if(!(a|b))break;if(a&b)return;int o=a?a:b;I nx,ny;if(o&8){ny=H-1;nx=x+(I)((L)(x2-x)*(ny-y)/(y2-y));}else if(o&4){ny=0;nx=x+(I)((L)(x2-x)*(ny-y)/(y2-y));}else if(o&2){nx=W-1;ny=y+(I)((L)(y2-y)*(nx-x)/(x2-x));}else{nx=0;ny=y+(I)((L)(y2-y)*(nx-x)/(x2-x));}if(a){x=nx;y=ny;}else{x2=nx;y2=ny;}}
 if(code(x,y)|code(x2,y2))return;c=rgba(c);I dx=x2>x?x2-x:x-x2,dy=y2>y?y-y2:y2-y,sx=x<x2?1:-1,sy=y<y2?1:-1,err=dx+dy;U *p=buf();for(;;){p[y*W+x]=c;if(x==x2&&y==y2)break;I e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
}
static L edge(I ax,I ay,I bx,I by,I x,I y){return (L)(bx-ax)*(2L*y+1-2L*ay)-(L)(by-ay)*(2L*x+1-2L*ax);}
static int top(I ax,I ay,I bx,I by){return by<ay||(by==ay&&bx>ax);}
EXPORT void triangle(I ax,I ay,I bx,I by,I cx,I cy,U c){L area=(L)(bx-ax)*(cy-ay)-(L)(by-ay)*(cx-ax);if(!area)return;if(area<0){I t=bx;bx=cx;cx=t;t=by;by=cy;cy=t;}I x0=max(0,min(ax,min(bx,cx))),x1=min(W,max(ax,max(bx,cx))),y0=max(0,min(ay,min(by,cy))),y1=min(H,max(ay,max(by,cy)));if(x0>=x1||y0>=y1)return;c=rgba(c);L e0=edge(ax,ay,bx,by,x0,y0)-!top(ax,ay,bx,by),e1=edge(bx,by,cx,cy,x0,y0)-!top(bx,by,cx,cy),e2=edge(cx,cy,ax,ay,x0,y0)-!top(cx,cy,ax,ay);L dx0=-2L*(by-ay),dx1=-2L*(cy-by),dx2=-2L*(ay-cy);U *p=buf();for(I y=y0;y<y1;y++){L a=e0,b=e1,d=e2;for(I x=x0;x<x1;x++){if((a|b|d)>=0)p[y*W+x]=c;a+=dx0;b+=dx1;d+=dx2;}e0+=2L*(bx-ax);e1+=2L*(cx-bx);e2+=2L*(ax-cx);}}
EXPORT void circle(I x,I y,I r,U c){if(r<0)return;c=rgba(c);I a=max(0,y-r),b=min(H-1,y+r);L rr=(L)r*r;for(I yy=a;yy<=b;yy++){L dy=(L)yy-y;I dx=(I)__builtin_sqrt((double)(rr-dy*dy));span(yy,x-dx,x+dx+1,c);}}
