// Quote form: checks the fields, sends without leaving the page, then shows the thank-you.
{
const f=document.getElementById('quote'),msg=document.getElementById('msg'),btn=f.querySelector('.btn');
const rules={name:v=>v?'':'Enter your name.',email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?'':'Enter an email address we can reply to, like name@example.com.',message:v=>v?'':'Tell us a little about the job.'};
const field=k=>f.elements[k];
const check=k=>{const t=rules[k](field(k).value.trim());document.getElementById('e-'+k).textContent=t;t?field(k).setAttribute('aria-invalid','true'):field(k).removeAttribute('aria-invalid');return !t};
for(const k in rules)field(k).addEventListener('input',()=>field(k).hasAttribute('aria-invalid')&&check(k));
f.addEventListener('submit',async e=>{
 e.preventDefault();msg.textContent='';
 const bad=Object.keys(rules).filter(k=>!check(k));if(bad.length){field(bad[0]).focus();return}
 btn.disabled=true;btn.textContent='Sending';
 let r={},ok=false;
 try{ok=true}catch{r={}}
 btn.disabled=false;btn.textContent='Request a quote';
 if(!ok){if(r.fields)for(const k in r.fields)if(rules[k]){document.getElementById('e-'+k).textContent=r.fields[k];field(k).setAttribute('aria-invalid','true')}
  msg.textContent=r.error||'Your request didn’t go through. Please call (916) 304-4979 or email rj@melzakmedia.com.';return}
 const d=document.createElement('div');d.className='done';d.tabIndex=-1;d.innerHTML='<h2>Preview only</h2><p>Nothing was sent. On the finished site this says “Request sent”.</p>';
 document.getElementById('slot').replaceChildren(d);d.focus({preventScroll:true});

 scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
});
}
