// Sound for the ride, off until the visitor turns it on. home.js calls MelzakSound.set(position, leaving) as the page scrolls.
// The room has two taps on a microphone, the cable a rush of air, and the arena the same taps and a crowd.
// voice-room and voice-arena can hold a real recording of "Can everyone hear me?" instead: see README.md.
window.MelzakSound=(stage,dir)=>{
const b=document.createElement('button'),cl=x=>Math.min(1,Math.max(0,x)),NAMES=['voice-room','voice-arena','loop-room','loop-rush','loop-crowd'];
b.type='button';b.className='sound';b.textContent='Turn sound on';stage.append(b);
let ctx,out,buf,bus={},rush,on=false,busy=false,pos=0,stay=1,speed=0,was=0,zone='',playing=null;
const ramp=(p,v,t)=>p.setTargetAtTime(v,ctx.currentTime,t);
async function start(){
 const C=window.AudioContext||window.webkitAudioContext;ctx=new C();ctx.resume();
 out=ctx.createGain();out.gain.value=0;const lim=ctx.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=12;lim.attack.value=.004;out.connect(lim);lim.connect(ctx.destination);
 const got=await Promise.all(NAMES.map(async n=>{const r=await fetch(`${dir}${n}.mp3`);if(!r.ok)throw Error(n);const a=await r.arrayBuffer();return new Promise((y,x)=>ctx.decodeAudioData(a,y,x))}));
 buf=Object.fromEntries(NAMES.map((n,i)=>[n,got[i]]));
 for(const n of['room','rush','crowd']){const v=bus[n]=ctx.createGain();v.gain.value=0;v.connect(out);const s=ctx.createBufferSource(),q=buf['loop-'+n],L={room:8,rush:6,crowd:10}[n];s.buffer=q;s.loop=true;s.loopStart=.15;s.loopEnd=.15+L;if(n==='rush'){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;s.connect(f);f.connect(v);rush={s,f}}else s.connect(v);s.start(0,.15)}
}
function say(n,to){playing?.stop();const s=ctx.createBufferSource();s.buffer=buf[n];s.connect(bus[to]);s.start();playing=s;s.onended=()=>{if(playing===s)playing=null}}
function mix(){if(!on||!buf)return;
 const room=1-cl((pos-.3)/.12),fast=cl((pos-.28)/.1)*(1-cl((pos-.6)/.07)),hall=cl((pos-.61)/.05);
 ramp(bus.room.gain,room,.12);ramp(bus.rush.gain,fast*(.42+.75*speed),.09);ramp(bus.crowd.gain,hall,.12);
 ramp(rush.f.frequency,700+5200*Math.max(speed,cl((pos-.4)/.2)*.6),.1);ramp(rush.s.playbackRate,.8+.5*cl((pos-.38)/.26)+.25*speed,.12);
 ramp(out.gain,stay,.15);
 // each place speaks once on the way in, and again if you leave and come back
 const z=stay<.4?'away':pos<.22?'room':pos>.64?'hall':pos>.36&&pos<.58?'cable':zone;
 if(z!==zone){zone=z;if(z==='room')say('voice-room','room');if(z==='hall')say('voice-arena','crowd')}}
b.onclick=async()=>{if(busy)return;busy=true;
 try{if(!ctx){b.textContent='Loading sound';await start()}
  on=!on;if(on){await ctx.resume();zone='';mix()}else{ramp(out.gain,0,.06);setTimeout(()=>{if(!on)ctx.suspend()},400)}
  b.textContent=on?'Turn sound off':'Turn sound on'}
 catch{ctx?.close?.();ctx=buf=null;on=false;b.textContent='Sound didn’t load. Try again'}
 busy=false};
document.addEventListener('visibilitychange',()=>{if(ctx&&on)document.hidden?ctx.suspend():ctx.resume()});
return{set(p,s){speed=Math.max(speed*.9,cl(Math.abs(p-was)*90));was=pos=p;stay=s;mix()},busy:()=>on&&speed>.02,el:b,state:()=>({on,zone,pos,stay,ctx,out})}};
