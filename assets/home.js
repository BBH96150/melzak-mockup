// Ride the signal: a voice in a meeting room, through the cable, into an arena. Pre-rendered frames, four to a sheet.
// 0-23 the room, looping. 24-151 the ride. 152-175 the arena, looping.
// The first bit of scroll starts the ride, which then plays itself at one speed. Scrolling back up plays it in reverse.
// Without this script, or with motion turned off, the page shows two still pictures.
{
const box=document.querySelector('.scenes'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const DIR=box.dataset.dir,SHEETS=+box.dataset.sheets,A=24,B=152,N=176;
if(SHEETS&&!calm.matches&&!navigator.connection?.saveData){
const cl=x=>Math.min(1,Math.max(0,x)),ease=t=>t*t*(3-2*t);
const FPS=30,TIME=(B-1-A)/FPS; // seconds for the whole ride: raise FPS to make it shorter
const NUDGE=.05; // how much of a screen you scroll before it takes over
const stage=document.createElement('div'),cv=document.createElement('canvas'),g=cv.getContext('2d',{alpha:false});
const says=[...box.querySelectorAll('.say')],poster=box.querySelector('picture');
stage.className='stage';cv.setAttribute('role','img');cv.setAttribute('aria-label','Rings of light spread from a person speaking in a meeting room, travel through a copper cable, and light up a full arena');
stage.append(poster,cv,...says);box.replaceChildren(stage);box.classList.add('film');
const sound=window.MelzakSound?.(stage,box.dataset.sound);

const sets={};let set,W=0,H=0,pos=0,raf=0,last='',seen=true;
let at='room',dir=0,then=0,arrived=0; // at: 'room' or 'hall', where the ride rests. dir: 1 or -1 while it plays
// the opening loop first, then ever finer steps through the ride, so scrubbing works before everything has arrived
const load=k=>sets[k]??=(()=>{const f=Array(SHEETS),order=[...new Set([0,1,2,3,4,5,6,...[8,4,2,1].flatMap(d=>Array.from({length:Math.ceil((SHEETS-6)/d)},(_,i)=>6+i*d))])];let live=0,at=0;
 const pump=()=>{while(live<4&&at<order.length){const i=order[at++];live++;const m=new Image();m.src=`${DIR}${k}-${String(i).padStart(2,'0')}.webp`;m.decode().then(()=>{f[i]=m;last='';tick()},()=>{}).finally(()=>{live--;pump()})}};pump();return f})();
// a frame, or the nearest one that has arrived within the same part
function find(i){const s=i>>2;if(set[s])return[set[s],i&3];const lo=i<A?0:6,hi=i<A?5:SHEETS-1;for(let d=1;d<SHEETS;d++){if(s-d>=lo&&set[s-d])return[set[s-d],3];if(s+d<=hi&&set[s+d])return[set[s+d],0]}}
function size(){const w=stage.clientWidth,h=stage.clientHeight,r=Math.min(devicePixelRatio||1,1.5);W=w;H=h;cv.width=W*r;cv.height=H*r;g.setTransform(r,0,0,r,0,0);g.imageSmoothingQuality='high';set=load(W/H<.85?'tall':'wide');last='';tick()}
function put(i,a){const q=find(i);if(!q)return false;const[m,c]=q,w=m.naturalWidth/2,h=m.naturalHeight/2,s=Math.max(W/w,H/h);g.globalAlpha=a;g.drawImage(m,(c&1)*w,(c>>1)*h,w,h,(W-w*s)/2,(H-h*s)/2,w*s,h*s);g.globalAlpha=1;return true}
// the page holds still while the ride plays. Scroll the other way to turn it round; Escape skips to the end
const root=document.documentElement,span=()=>box.offsetHeight-H,top=()=>scrollY-box.offsetTop;
function rest(p){at=p;dir=0;pos=p==='hall'?1:0;arrived=performance.now();root.classList.remove('riding');last='';tick()}
function play(d){dir=d;then=0;root.classList.add('riding');tick()}
function finish(){const p=dir>0?'hall':'room',y=top();rest(p);if(y>=-1&&y<=span()+H*.5)scrollTo({top:box.offsetTop+(p==='hall'?span():0),behavior:'instant'})}
let used=false;for(const e of['wheel','touchmove','keydown','pointerdown'])addEventListener(e,()=>{used=true},{passive:true,once:true});
function check(){const y=top(),end=span(),n=H*NUDGE;
 if(y>end+H*.5){if(dir||at==='room')rest('hall');return} // jumped past it, with End or a link
 if(dir)return;
 if(!used&&y>n&&performance.now()<4000){rest('hall');return} // the browser put them back where they were
 if(at==='room'&&y>n)play(1);else if(at==='hall'&&y<end-n)play(-1)}
const turn=d=>{if(dir&&d&&Math.sign(d)!==dir)play(-dir)};
addEventListener('wheel',e=>{if(!dir)return;if(e.cancelable&&!e.ctrlKey)e.preventDefault();if(Math.abs(e.deltaY)>12)turn(e.deltaY)},{passive:false});
let ty=0;addEventListener('touchstart',e=>{ty=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',e=>{if(!dir||e.touches.length>1)return;if(e.cancelable)e.preventDefault();const y=e.touches[0].clientY;if((ty-y)*dir>0)ty=y;else if(Math.abs(ty-y)>50){turn(ty-y);ty=y}},{passive:false});
addEventListener('keydown',e=>{if(dir&&e.key==='Escape')finish()});
function tick(){if(!raf&&set)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;const r=box.getBoundingClientRect();
 if(dir){pos=cl(pos+(then?Math.min(.05,(now-then)/1000):0)*dir/TIME);then=now;if(pos===(dir>0?1:0))finish();else tick()}
 [1-cl((pos-.01)/.08),cl((pos-.8)/.08)].forEach((v,i)=>{const e=says[i],o=ease(v);e.style.opacity=o;e.style.visibility=o?'visible':'hidden'});
 // the sound fades as the ride scrolls away
 sound?.set(pos,cl(r.bottom/H));if(sound?.busy())tick();
 if(!seen)return;
 // at each end the ride eases into a short loop, which starts from the frame the ride stopped on
 const f=A+pos*(B-1-A),since=now-arrived,room=at==='room'&&dir>=0?1-cl(pos/.03):0,hall=at==='hall'&&dir<=0?1-cl((1-pos)/.03):0,loop=Math.floor(Math.max(0,since)/1000*(at==='hall'?14:18))%A;if(room||hall)tick();
 const key=`${f.toFixed(1)}|${room||hall?loop:''}|${room}|${hall}`;if(key===last)return;last=key;
 let ok=room<1&&hall<1?put(Math.round(f),1):false;if(room)ok=put(loop,ok?room:1)||ok;if(hall)ok=put(B+loop,ok?hall:1)||ok;
 if(ok)poster.hidden=true}
new IntersectionObserver(e=>{seen=e[0].isIntersecting;last='';tick()}).observe(stage);
addEventListener('scroll',()=>{check();tick()},{passive:true});
new ResizeObserver(size).observe(stage);
calm.addEventListener('change',()=>location.reload());
}}
