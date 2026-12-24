const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion:reduce)')
const curtain=$('overture'),root=document.documentElement
let playing=false,tracks=[],priorFocus
const smooth='cubic-bezier(.19,1,.27,1)',swoop='cubic-bezier(.76,0,.19,1)'
const at=sel=>curtain.querySelector(sel)
function cue(el,keys,delay,duration,easing=smooth){
 const a=el.animate(keys,{delay,duration,fill:'both',easing})
 tracks.push(a)
 return a
}
function materialize(el,start,from='translateY(22px)',duration=530){
 cue(el,[{opacity:0,transform:from},{opacity:1,transform:'none'}],start,duration)
}
function cleanIntro(){
 if(!playing)return
 playing=false
 for(const a of tracks){a.onfinish=null;a.cancel()}
 tracks=[]
 curtain.hidden=true
 curtain.querySelectorAll('.artifact,.veil,.flare,.burst i').forEach(n=>n.remove())
 root.classList.remove('opening','play-requested')
 for(const n of document.querySelectorAll('body>header,body>main,body>#shows'))n.inert=false
 if(priorFocus)priorFocus.focus({preventScroll:true})
}
function prepareIntro(replay){
 if(playing||(!replay&&reduced.matches))return
 playing=true;priorFocus=replay?$('replay'):null
 root.classList.add('opening')
 if(replay)root.classList.add('play-requested')
 $('room').classList.remove('full')
 window.scrollTo({top:0,behavior:'instant'})
 curtain.hidden=false;curtain.classList.add('priming')
 for(const n of document.querySelectorAll('body>header,body>main,body>#shows'))n.inert=true
 $('skip').focus({preventScroll:true})
}
function launch(){
 if(!playing)return
 try{
 curtain.classList.remove('priming')
 const w=curtain.clientWidth,h=curtain.clientHeight
 const midX=w*.5,midY=h*.5
 const growth=Math.min(w*.77,h*.72)
 const dial=$('dial'),box=dial.getBoundingClientRect()
 const watch=dial.cloneNode(true)
 watch.removeAttribute('id')
 for(const el of watch.querySelectorAll('[id]')){
  if(el.id==='rim'||el.id==='face')el.id='tracking-'+el.id
  else el.removeAttribute('id')
 }
 for(const el of watch.querySelectorAll('[fill],[stroke]'))for(const prop of ['fill','stroke']){
  const color=el.getAttribute(prop)
  if(color?.startsWith('url(#'))el.setAttribute(prop,color.replace('url(#','url(#tracking-'))
 }
 watch.setAttribute('class','watch artifact')
 watch.style.cssText='width:'+growth+'px;height:'+growth+'px;left:'+(midX-growth/2)+'px;top:'+(midY-growth/2)+'px'
 curtain.append(watch)
 const hand=watch.querySelectorAll(':scope > path')
 hand.forEach((el,i)=>{
  el.style.transformOrigin='0px 0px'
  const end=el.style.transform||'rotate(0deg)'
  cue(el,[{transform:'rotate(-'+(i?900:200)+'deg)'},{transform:end}],320,2380,'cubic-bezier(.15,.64,.25,1)')
 })
 const delta=(r,s)=>'translate3d('+(r.left+r.width/2-midX)+'px,'+(r.top+r.height/2-midY)+'px,0) scale('+s+')'
 const landing=delta(box,Math.min(box.width,box.height)/growth)
 cue(watch,[{opacity:0,transform:'scale(.28) rotate(-85deg)'},{opacity:1,transform:'scale(1.03) rotate(2deg)',offset:.83},{opacity:1,transform:'scale(1) rotate(0deg)'}],0,1430)
 cue(watch,[{transform:'scale(1)'},{transform:landing}],2710,1280,swoop).effect.updateTiming({fill:'forwards'})
 watch.querySelectorAll('circle').forEach((el,i)=>{
  if(el.closest('.seconds'))return
  el.style.transformOrigin='0px 0px'
  materialize(el,60+i*69,'rotate('+(i%2?65:-72)+'deg) scale('+(i%2?.4:1.8)+')',970)
 })
 const veil=document.createElement('div');veil.className='veil';curtain.append(veil)
 cue(veil,[{opacity:0},{opacity:1,offset:.24},{opacity:1,offset:.66},{opacity:0}],900,2260,'ease-in-out')
 const flare=document.createElement('div');flare.className='flare';curtain.append(flare)
 cue(flare,[{opacity:0,transform:'scaleX(0)'},{opacity:.95,transform:'scaleX(.74)',offset:.42},{opacity:0,transform:'scaleX(1)'}],900,700)
 cue(at('.halo'),[{opacity:0,transform:'scale(.1)'},{opacity:.95,transform:'scale(.92)',offset:.35},{opacity:0,transform:'scale(1.48)'}],0,3100,'ease-out')
 cue(at('.rings'),[{transform:'scale(1.75) rotate(85deg)',opacity:0},{transform:'scale(1) rotate(12deg)',opacity:.76,offset:.35},{transform:'scale(.97) rotate(-12deg)',opacity:.4,offset:.84},{transform:'scale(1.28) rotate(-42deg)',opacity:0}],0,3350,'ease-in-out')
 for(let i=0;i<64;i++){
 const spark=document.createElement('i')
 at('.burst').append(spark)
 const angle=i*137.51,d=growth*(.43+(i*11%31)/73)
 spark.style.setProperty('--len',(i%9+1)*5+'px')
 const path=(r,x)=>'rotate('+angle+'deg) translateX('+r+'px) scaleX('+x+')'
 cue(spark,[{transform:path(d*.11,.12),opacity:0},{transform:path(d*.62,1.2),opacity:.85,offset:.43},{transform:path(d*1.45,.08),opacity:0}],120+i%13*82,1390+(i%6)*160,'ease-out')
 }
 materialize(at('.signature'),60,'translateY(-16px)',940)
 materialize(at('.dateline'),1450,'translateY(15px)',820)
 for(const sel of ['.dateline','.signature'])cue(at(sel),[{opacity:1},{opacity:0}],2420,460).effect.updateTiming({fill:'forwards'})
 const title=$('word'),size=title.getBoundingClientRect(),scale=Math.min(w*.77/size.width,h*.32/size.height,6)
 function lettering(target,big){
  const style=getComputedStyle(target),r=target.getBoundingClientRect(),word=document.createElement('div')
  word.className='artifact name '+(big?'big':'small')
  const unit=big?scale:scale*.88,centerY=midY+(big?.21:-.59)*size.height*scale
  Object.assign(word.style,{fontSize:parseFloat(style.fontSize)*unit+'px',letterSpacing:parseFloat(style.letterSpacing)*unit+'px'})
  curtain.append(word)
  for(const [i,letter] of [...target.textContent].entries()){
   const b=document.createElement('b');b.textContent=letter;word.append(b)
   const side=i-(target.textContent.length-1)/2
   cue(b,[{opacity:0,transform:'perspective(500px) translate3d('+side*10+'px,'+(big?55:-25)+'px,-110px) rotateX('+(big?-72:60)+'deg)'},{opacity:1,transform:'none'}],(big?1090:840)+Math.abs(side)*84,735)
  }
  const dim=word.getBoundingClientRect()
  word.style.left=midX-dim.width/2+'px';word.style.top=centerY-dim.height/2+'px'
  const transform='translate3d('+(r.left+r.width/2-midX)+'px,'+(r.top+r.height/2-centerY)+'px,0) scale('+r.width/dim.width+','+r.height/dim.height+')'
  cue(word,[{transform:'scale(1)'},{transform}],big?2800:2760,big?1190:1230,swoop)
 }
 lettering(title,true);lettering(document.querySelector('h1 span'),false)
 cue(at('.cosmos'),[{opacity:1},{opacity:0}],2670,800,'ease-in')
 cue(at('.void'),[{opacity:1},{opacity:0}],2920,650,'linear')
 for(const n of [dial,document.querySelector('h1')])cue(n,[{opacity:0},{opacity:1}],3900,120,'linear')
 for(const n of curtain.querySelectorAll('.artifact'))cue(n,[{opacity:1},{opacity:0}],3900,120,'linear').effect.updateTiming({fill:'forwards'})
 cue($('room'),[{clipPath:'inset(49.85% 47% round 12px)'},{clipPath:'inset(48% 0% round 16px)',offset:.35},{clipPath:'inset(0% 0% round 18px)'}],2970,1160,'cubic-bezier(.54,0,.21,1)')
 cue($('stage'),[{transform:'scale(1.22) translateY(4%)',opacity:.38},{transform:'none',opacity:1}],3170,1370)
 cue($('stage'),[{clipPath:'inset(0 0 56% 0)'},{clipPath:'inset(0 0 0% 0)'}],3480,920,'cubic-bezier(.35,0,.25,1)')
 document.querySelectorAll('.plan>.flex').forEach((row,i,all)=>materialize(row,3560+600*i/all.length,'translateY(18px) scale(.96)',390))
 cue(document.querySelector('aside'),[{opacity:0},{opacity:1}],3230,690)
 document.querySelectorAll('header .brand,header nav a,header .location').forEach((el,i)=>materialize(el,3240+i*90,'translateY(-35px)'))
 document.querySelectorAll('aside .over,aside .tags,aside>div:not(.poster,.total),.total>div,.total>a,.total>p').forEach((el,i)=>materialize(el,3750+i*69,'translateY(24px)',480))
 document.querySelectorAll('.top .group,.tools button,.legend span,.walk').forEach((el,i)=>materialize(el,3760+i*54,i<6?'translateY(-18px)':'translateY(20px)',450))
 materialize($('shows'),4110,'translateY(45px)',670)

 const done=cue(at('.rail i'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],0,4930,'linear')
 done.onfinish=cleanIntro
 }catch(err){cleanIntro();console.error(err)}
}
$('skip').onclick=cleanIntro
$('replay').onclick=()=>{prepareIntro(true);launch()}
window.addEventListener('keydown',e=>{
 if(!playing)return
 e.stopImmediatePropagation()
 if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();cleanIntro()}
},true)
window.addEventListener('resize',()=>{if(playing&&tracks.length)cleanIntro()})
reduced.addEventListener('change',e=>{if(e.matches)cleanIntro()})
prepareIntro(false)

window.addEventListener('seatwave-ready',launch,{once:true})