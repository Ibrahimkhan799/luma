const motionButton=$('motion')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let moving=!reduced.matches
function setMotion(v){
 moving=v
 document.documentElement.classList.toggle('still',!v)
 motionButton.setAttribute('aria-pressed',String(!v))
 motionButton.title=v?'Pause motion':'Enable motion'
 motionButton.setAttribute('aria-label',motionButton.title)
}
motionButton.onclick=()=>setMotion(!moving)
reduced.onchange=()=>setMotion(!reduced.matches)
setMotion(moving)
function glide(el,frames,duration=360){
 if(!moving||!el)return
 el.getAnimations().filter(a=>a.id==='glide').forEach(a=>a.cancel())
 el.animate(frames,{id:'glide',duration,easing:'cubic-bezier(.18,.79,.26,1)'})
}
function shift(el){glide(el,[{opacity:.38,transform:'translateY(5px)'},{opacity:1,transform:'none'}])}
let rot=0
function windClock(x){
 const h=+x.start.slice(11,13),m=+x.start.slice(14,16)
 rot+=360
 $('shortHand').style.transform='rotate('+(rot+h%12*30+m/2)+'deg)'
 $('longHand').style.transform='rotate('+(rot+m*6)+'deg)'
 document.querySelector('.date').classList.toggle('late',day(x)==='20')
 shift($('tags'));shift($('time'))
}
const air=document.createElement('div')
air.className='air'
$('room').prepend(air)
for(let i=0;i<32;i++){
 const mote=document.createElement('i')
 mote.style.cssText='left:'+((i*67)%100)+'%;top:'+(24+i*19%71)+'%;animation-duration:'+(6+i%9)+'s;animation-delay:-'+(i%14)+'s'
 air.append(mote)
}
new IntersectionObserver(([e])=>$('room').classList.toggle('offscreen',!e.isIntersecting)).observe($('room'))
document.addEventListener('click',e=>{
 const el=e.target.closest('button:not(th button),.primary')
 if(el)glide(el,[{transform:'scale(.94)'},{transform:'scale(1)'}],240)
})

