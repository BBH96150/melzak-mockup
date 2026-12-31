// Rolls rings of copper light over the scenes and photos on the inner pages.
// A scene (.live) comes with a map of how far each surface is from the sound, so the rings wrap around it. A photo (.lit) gets one ripple.
// Without this script, WebGL, or with motion turned off, the pages show still pictures.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)'),live=[...document.querySelectorAll('.live')],lit=[...document.querySelectorAll('.lit')];
const gc=document.createElement('canvas'),gl=calm.matches||navigator.connection?.saveData?null:gc.getContext('webgl',{alpha:false,preserveDrawingBuffer:true});
if(gl){
const VS='attribute vec2 p;varying vec2 u;uniform vec2 crop;void main(){u=.5+p*.5*crop;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}';
const COPPER='vec3 copper(vec3 c,float g,float h){return c+(1.-c)*(vec3(1.,.60,.32)*g+vec3(.95,.30,.07)*h);}';
const prog=fs=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,'precision highp float;varying vec2 u;'+COPPER+fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return new Proxy({p},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(p,k)})};
const scene=prog(`uniform sampler2D a,b;uniform float t,w,amp;
void main(){vec3 c=texture2D(a,u).rgb;float y=u.y/3.;vec2 q=vec2(texture2D(b,vec2(u.x,y)).r,texture2D(b,vec2(u.x,y+1./3.)).r)*2.-1.;float m=texture2D(b,vec2(u.x,y+2./3.)).r;
 float x=fract(atan(q.y,q.x)/6.28318-t+.5)-.5,k=smoothstep(.15,.7,length(q))*m*amp;
 gl_FragColor=vec4(copper(c,min(1.,1.25*k*exp(-x*x/(w*w))),min(1.,.55*k*exp(-x*x/(w*w*14.)))),1.);}`);
const photo=prog(`uniform sampler2D a;uniform float r,amp,asp;uniform vec2 o;
void main(){vec3 s=texture2D(a,u).rgb;float l=dot(s,vec3(.3,.59,.11));l=clamp((l-.5)*1.08+.5,0.,1.)*.92;float d=length((u-o)*vec2(asp,1.)),g=0.,h=0.;
 for(int i=0;i<3;i++){float x=d-r+float(i)*.17,f=1.-float(i)*.3;g+=f*exp(-x*x/.00016);h+=f*exp(-x*x/.004);}
 float k=amp*(.18+1.1*l);gl_FragColor=vec4(copper(vec3(l),min(1.,g*k),min(1.,h*k*.6)),1.);}`);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const tex=m=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,m);return t};
const get=async s=>{const m=new Image();m.src=s;await m.decode();return m};
let raf=0,dead=false;const all=[],go=()=>{if(!raf&&!dead)raf=requestAnimationFrame(draw)};
gc.addEventListener('webglcontextlost',()=>{dead=true;all.forEach(o=>o.cv.remove())});
function add(box,o){o.box=box;o.cv=document.createElement('canvas');o.cv.setAttribute('aria-hidden','true');o.g=o.cv.getContext('2d',{alpha:false});o.seen=false;all.push(o);
 new ResizeObserver(()=>{const r=Math.min(devicePixelRatio||1,1.5);o.cv.width=Math.round(box.clientWidth*r);o.cv.height=Math.round(box.clientHeight*r);go()}).observe(box);return o}
// one hidden WebGL canvas draws every picture in turn and copies it to its place on the page
function paint(o,P,im,oy=.5){const w=o.cv.width,h=o.cv.height;if(!w||!h)return;if(gc.width<w)gc.width=w;if(gc.height<h)gc.height=h;gl.viewport(0,0,w,h);const s=Math.max(w/im.w,h/im.h),cx=w/(im.w*s),cy=h/(im.h*s);gl.uniform2f(P.crop,cx,cy);return()=>{gl.drawArrays(gl.TRIANGLES,0,3);o.g.drawImage(gc,0,gc.height-h,w,h,0,0,w,h);if(!o.cv.isConnected)o.box.append(o.cv)}}
function draw(now){raf=0;if(dead)return;let more=false;
 for(const o of all){if(!o.seen)continue;
  if(o.a){more=true;const dt=Math.min(.05,(now-(o.last||now))/1000);o.last=now;o.boost=Math.max(0,(o.boost||0)-dt*1.6);o.t=((o.t||0)+dt*(o.speed+o.boost*.5))%1;o.in=Math.min(1,(o.in||0)+dt/.9);
   gl.useProgram(scene.p);const d=paint(o,scene,o);if(!d)continue;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.a);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,o.b);gl.uniform1i(scene.a,0);gl.uniform1i(scene.b,1);gl.uniform1f(scene.t,o.t);gl.uniform1f(scene.w,.055);gl.uniform1f(scene.amp,(1+o.boost*.6));d()}
  else if(o.m&&o.from){const e=(now-o.from)/1500;if(e>=1){o.from=0;o.cv.remove();continue}more=true;
   gl.useProgram(photo.p);const d=paint(o,photo,o);if(!d)continue;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.m);gl.uniform1i(photo.a,0);const w=o.cv.width/o.cv.height,ix=o.x-.5,iy=o.y-.5,s=Math.max(o.cv.width/o.w,o.cv.height/o.h);
   gl.uniform2f(photo.o,.5+ix*o.cv.width/(o.w*s),.5+iy*o.cv.height/(o.h*s));const asp=o.w/o.h;gl.uniform1f(photo.asp,asp);gl.uniform1f(photo.r,(1-(1-e)**1.7)*(Math.hypot(asp,1)+.4));gl.uniform1f(photo.amp,Math.min(1,e*12)*(1-e)**.7);d()}}
 if(more)go()}
for(const box of live){const o=add(box,{speed:+box.dataset.speed||.38});
 new IntersectionObserver(async([e])=>{o.seen=e.isIntersecting;o.last=0;if(o.seen&&!o.ask){o.ask=1;const k=box.dataset.only||(box.clientWidth/box.clientHeight<1.1?'tall':'wide'),n=box.dataset.scene+'-'+k;
  try{const[a,b]=await Promise.all([get(`${n}-b.webp`),get(`${n}-d.webp`)]);o.w=a.naturalWidth;o.h=a.naturalHeight;o.b=tex(b);o.a=tex(a)}catch{o.ask=2}}go()},{rootMargin:'20%'}).observe(box);
 box.pulse=()=>{o.boost=Math.min(1,(o.boost||0)+.45);go()}}
// a photo answers once when it arrives, and again from wherever the pointer enters it
for(const box of lit){const im=box.querySelector('img'),o=add(box,{}),host=box.closest('a')||box;
 const ring=async(x,y)=>{if(o.from||dead)return;if(!o.m){try{await im.decode()}catch{return}if(o.m||dead)return;const p=getComputedStyle(im).objectPosition.split(' ').map(parseFloat);
   const c=document.createElement('canvas'),r=Math.min(1,1600/im.naturalWidth),W=box.clientWidth,H=box.clientHeight,s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=W/s,h=H/s;c.width=w*r;c.height=h*r;c.getContext('2d').drawImage(im,(im.naturalWidth-w)*p[0]/100,(im.naturalHeight-h)*p[1]/100,w,h,0,0,c.width,c.height);
   o.w=c.width;o.h=c.height;o.m=tex(c)}
  o.x=x;o.y=y;o.from=performance.now();go()};
 new ResizeObserver(()=>{if(o.m&&!o.from){gl.deleteTexture(o.m);o.m=null}}).observe(box);
 new IntersectionObserver(([e])=>{o.seen=e.isIntersecting},{}).observe(box);
 const first=new IntersectionObserver(([e])=>{if(e.isIntersecting){first.disconnect();ring(.5,1.05)}},{threshold:.35});first.observe(box);
 if(matchMedia('(hover:hover)').matches)host.addEventListener('pointerenter',e=>{const r=box.getBoundingClientRect();ring((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)})}
// on the contact page the room reacts as you type
document.querySelector('#quote')?.addEventListener('input',()=>live.forEach(b=>b.pulse()));
calm.addEventListener('change',()=>location.reload());
}}
