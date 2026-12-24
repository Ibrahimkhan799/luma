import shows from './data.json'
import {theatre} from './scene.js'
const $=id=>document.getElementById(id),money=n=>n.toLocaleString('en-US'),uniq=a=>[...new Set(a)],day=t=>t.start.slice(8,10),hr=t=>(+t.start.slice(11,13)%12||12)+t.start.slice(13,16)+(+t.start.slice(11,13)<12?' AM':' PM'),dt=t=>(day(t)=='19'?'Sat 19':'Sun 20')+' Dec',low=t=>Math.min(...Object.values(t.prices)),cost=t=>{let a=low(t),b=Math.max(...Object.values(t.prices));return isFinite(a)?money(a)+(a==b?'':'–'+money(b)):'Unlisted'},tiers=t=>Object.entries(t.prices).map(([k,p])=>k+' '+money(p)).join(' · '),cities=uniq(shows.map(x=>x.city)),opts=(id,arr,v)=>{let s=$(id);s.replaceChildren(...arr.map(a=>Array.isArray(a)?new Option(a[1],a[0]):new Option(a,a)));if(v!=null)s.value=v},E=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons={clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l5 5',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.5',cinema:'M3 4h18v16H3z M7 4v16 M17 4v16 M3 9h4 M17 9h4 M3 15h4 M17 15h4',arrow:'M5 19 19 5 M6 5h13v13',cube:'M12 2 2 7.5v10L12 23l10-5.5v-10z M2 7.5 12 13l10-5.5M12 13v10',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',move:'M2 12h20 M12 2v20 M5 9l-3 3 3 3 M19 9l3 3-3 3 M9 5l3-3 3 3 M9 19l3 3 3-3',download:'M12 2v13 M6 9l6 6 6-6 M3 16v5h18v-5'}
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[i.dataset.i]+'"/></svg>')
let t,picked=[],mode=3,model,flatZoom=1,filtered=[],boot=false
const hasMap=x=>!!x.rows,visible=x=>x.count!=null&&x.count>0,good=a=>a.find(x=>hasMap(x)&&visible(x)&&x.start.slice(11,13)>='11')||a.find(x=>hasMap(x)&&visible(x))||a.find(visible)||a[0]
const about=()=>{ $('copy').innerHTML=`<p>This snapshot covers ${shows.length} Avengers: Doomsday screenings at ${uniq(shows.map(x=>x.venue)).length} cinemas in ${cities.length} cities. Prices were listed for ${shows.filter(x=>isFinite(low(x))).length} shows, counts for ${shows.filter(x=>x.count!=null).length} and seat maps for ${shows.filter(hasMap).length}. Other cinemas may have additional shows.</p><p>Checked 16 December 2026. Local start times include overnight shows. Cinema sites may list them under the previous evening. Unmarked language defaults to English at CUE, CineStar and Universal. Nueplex marked shows subject to censor.</p><p>Cinepax maps provide seat numbers, tiers and availability. Some screens returned only a schedule count. When counts differ, the map is shown first. Room dimensions, aisles and sightlines are illustrative. Seats can change before checkout. Fees and glasses may cost extra.</p><p>Unlisted means the venue did not publish a figure here. CUE requires sign-in. The links in each row open the cinema’s booking or listing page.</p><p>Sources · ${[['Cinepax','web.cinepax.com'],['CineStar','cinestar.pk'],['Universal','universalcinemas.com'],['CUE','cuecinemas.com'],['Nueplex','www.nueplex.com']].map(([n,u])=>'<a href="https://'+u+'" target="_blank">'+n+'</a>').join(' · ')}</p><p class="small">Chair model created in Sculta MCP · Rendered with Three.js</p>`;$('info').showModal()}
$('about').onclick=$('method').onclick=about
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


document.querySelectorAll('aside>div').forEach((n,i)=>n.style.setProperty('--n',i))
function show(x,defer=false){

 if(!x)return;$('preview').textContent='View from seat';t=x;picked=[];flatZoom=1
 opts('city',cities,t.city);opts('cinema',uniq(shows.filter(v=>v.city==t.city).map(v=>v.venue)),t.venue)
 const here=shows.filter(v=>v.venue===t.venue)
 for(let [key,d] of [['sat','19'],['sun','20']]){
 let a=here.filter(v=>day(v)==d);$(key).disabled=!a.length;$(key).classList.toggle('active',day(t)==d);$(key).onclick=()=>day(t)!=d&&show(good(a))}
 opts('time',here.filter(v=>day(v)==day(t)).map(v=>[v.id,[hr(v),v.screen,v.fmt,v.lang=='Urdu'?'Urdu':'',v.count===0?'Sold out':''].filter(Boolean).join(' · ')]),t.id)
 $('available').textContent=t.count==null?'Count unlisted':t.count+' seats left'
 $('bar').hidden=!t.cap
 $('bar').firstElementChild.style.width=t.cap?(100*t.count/t.cap)+'%':'0%'
 if(t.cap)$('available').textContent=t.count+' of '+t.cap+' left'
 $('tags').innerHTML=[t.fmt,t.lang,t.screen].filter(Boolean).map(s=>'<span>'+E(s)+'</span>').join('')
 $('book').href=t.link;$('book').firstChild.textContent=(t.count===0?'Check again':t.venue.startsWith('Nueplex')?'See showtimes':'Book at '+t.venue.split(' ')[0])+' '
 windClock(t);syncShow()
 if(defer&&$('room').getBoundingClientRect().bottom<=0)viewPending=true
 else mount()
}
$('city').onchange=()=>show(good(shows.filter(x=>x.city==$('city').value&&day(x)==day(t)))||good(shows.filter(x=>x.city==$('city').value)))
$('cinema').onchange=()=>{let a=shows.filter(x=>x.venue==$('cinema').value);show(good(a.filter(x=>day(x)==day(t)))||good(a))}
$('time').onchange=()=>show(shows[$('time').value])
const seats=()=>t.rows.flatMap(([r,row],j)=>row.map(([n,ok,idx,col],i)=>({key:r+'-'+n,name:r+' · '+n,r,j,i,col,ok,price:Object.values(t.prices)[idx],tier:Object.keys(t.prices)[idx]})))
function refresh(){
 let n=picked.length;shift($('price'))
 $('selection').textContent=n?n+' selected':'Ticket price'
 $('price').textContent=n?(picked.every(s=>s.price)?'PKR '+money(picked.reduce((v,s)=>v+s.price,0)):'Check tier'):isFinite(low(t))?'PKR '+cost(t):'Unlisted'
 $('choices').innerHTML=picked.map(s=>'<button data-k="'+s.key+'">'+s.key+' ×</button>').join('')
 $('details').textContent=[n?'Estimated total before fees':Object.keys(t.prices).length==1?Object.keys(t.prices)[0]+' · Per seat':isFinite(low(t))?'Per seat · Varies by tier':'Check price with venue',t.left!=t.count?'Schedule lists '+t.left+' left':'',t.biz!==t.start.slice(0,10)?'Listed under '+t.biz.slice(-2)+' Dec night':''].filter(Boolean).join(' · ')
 $('preview').hidden=!n||mode!=3||!model
 if(model){if(!n&&$('preview').textContent=='Exit seat view'){model.zoom(0);$('preview').textContent='View from seat'}model.paint(picked)}
 document.querySelectorAll('.plan button').forEach(b=>b.classList.toggle('pick',picked.some(s=>s.key==b.dataset.k)))
}
function choose(s){if(!s?.ok)return;picked=picked.some(x=>x.key==s.key)?picked.filter(x=>x.key!=s.key):[...picked,s];marks.set(t.id,picked.map(q=>q.key));drawPreview(t);refresh()}
$('choices').onclick=e=>choose(picked.find(x=>x.key==e.target.dataset.k))
function mount(){
 viewPending=false
 $('preview').textContent='View from seat';let stage=$('stage');model?.dispose();model=null;stage.replaceChildren();glide(stage,[{opacity:.32,transform:'scale(1.022)'},{opacity:1,transform:'none'}],440);$('tip').hidden=true
 $('room').classList.toggle('flat-mode',mode===2&&hasMap(t))

 document.querySelector('.legend').hidden=!hasMap(t)
 for(let k of ['plus','minus','reset','two','three'])$(k).disabled=!hasMap(t)
 $('three').classList.toggle('active',mode==3);$('two').classList.toggle('active',mode==2)
 if(!t.rows){
 stage.innerHTML='<div class="flat"><div class="empty"><h2>'+E(t.venue)+'<br>'+dt(t)+' · '+hr(t)+'</h2><p>'+(t.count===0?'No seats left in this snapshot.':t.count==null?'Check the cinema for seat availability.':'The cinema lists '+t.count+' seats left. Individual seat positions were unavailable.')+'</p><p>'+E(tiers(t)||t.note||'')+'</p><button class="btn" id="alt">Find shows with seat maps</button></div></div>'
 refresh();$('alt').onclick=()=>{filterReset();$('fc').value=shows.some(x=>x.city==t.city&&hasMap(x))?t.city:'All cities';$('fa').value='With seat map';table();$('shows').scrollIntoView()};return}
 let items=seats()
 const keys=marks.get(t.id)||[]
 picked=keys.map(k=>items.find(s=>s.key===k)).filter(Boolean)
 drawPreview(t)
 if(mode==3){
 try{model=theatre(stage,items,t,choose,$('tip'));refresh();return}catch(err){console.warn(err);mode=2;return mount()}
 }
 stage.innerHTML='<div class="flat"><div class="plan"><div class="screen">SCREEN</div>'+t.rows.map(([r,row],j)=>'<div class="flex"><b>'+r+'</b>'+items.filter(s=>s.j==j).map(s=>'<button data-k="'+s.key+'" '+(s.ok?'':'disabled')+' title="'+s.key+' · '+(s.ok?'PKR '+s.price:'Taken')+'">'+s.key.slice(r.length+1)+'</button>').join('')+'<b>'+r+'</b></div>').join('')+'</div></div>'
 stage.querySelector('.plan').onclick=e=>choose(items.find(x=>x.key==e.target.dataset.k))
 stage.querySelectorAll('.plan>.flex').forEach((r,i)=>r.style.setProperty('--row',Math.min(14,i)));sizeFlat();refresh()
}
function sizeFlat(){
 const stage=$('stage'),small=stage.clientWidth<610
 const cols=Math.max(...t.rows.map(r=>r[1].length))+2
 const size=Math.min(39,Math.max(15,Math.min((stage.clientWidth-(small?14:40))/cols-(small?2:4),(stage.clientHeight-(small?178:222))/t.rows.length-(small?2:4))))
 stage.style.setProperty('--sz',size*flatZoom+'px')
}
new ResizeObserver(()=>{if(mode==2&&t?.rows)sizeFlat()}).observe($('stage'))
$('two').onclick=()=>{mode=2;mount()};$('three').onclick=()=>{mode=3;mount()}
for(let [k,v] of [['plus',1.23],['minus',.813],['reset',0]])$(k).onclick=()=>{if(model){model.zoom(v);$('preview').textContent='View from seat'}else{flatZoom=v?Math.max(.7,Math.min(3,flatZoom*v)):1;sizeFlat()}}
$('preview').onclick=()=>{model?.view(picked.at(-1));$('preview').textContent=$('preview').textContent=='View from seat'?'Exit seat view':'View from seat'}
$('full').onclick=()=>{$('room').classList.toggle('full');if(mode==2&&t.rows)sizeFlat()}
window.addEventListener('keydown',e=>{if(e.key=='Escape')$('room').classList.remove('full')})
const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
const sorts=[
 ['city','City A–Z','City Z–A',x=>x.city],
 ['venue','Cinema A–Z','Cinema Z–A',x=>x.venue+' '+x.screen],
 ['date','Earliest','Latest',x=>x.start],
 ['format','Format A–Z','Format Z–A',x=>x.fmt+' '+x.lang],
 ['price','Lowest price','Highest price',x=>isFinite(low(x))?low(x):null],
 ['seats','Fewest seats','Most seats',x=>x.count],
 ['map','3D maps first','Details first',x=>hasMap(x)?0:1]
]
const headers=Array.from(document.querySelectorAll('thead th')).slice(0,sorts.length)
headers.forEach((th,i)=>{
 const [key]=sorts[i],button=document.createElement('button')
 button.textContent=th.textContent
 button.onclick=()=>{
  const current=$('order').value
  const desc=current===key+'-asc'||(key==='seats'&&current!==key+'-desc')
  $('order').value=key+(desc?'-desc':'-asc')
  table()
 }
 th.scope='col';th.replaceChildren(button)
})
function filterReset(){
 opts('fc',['All cities',...cities]);opts('fd',['Both dates','Sat 19 Dec','Sun 20 Dec']);opts('fl',['All languages','English','Urdu','Unlisted']);opts('ff',['All formats','2D','3D','3DX']);opts('fa',['Any availability','Seats left','With seat map','Sold out','Count unlisted']);opts('order',['Recommended',...sorts.flatMap(([key,asc,desc])=>[[key+'-asc',asc],[key+'-desc',desc]])]);$('search').value=''
}
function table(){
 let v=id=>$(id).value,match=(id,s)=>!$(id).selectedIndex||v(id)==s
 filtered=shows.filter(x=>match('fc',x.city)&&match('fd',dt(x))&&match('ff',x.fmt)&&match('fl',x.lang)&&[true,visible(x),hasMap(x),x.count===0,x.count==null][$('fa').selectedIndex]&&(x.venue+' '+x.screen+' '+x.city).toLowerCase().includes(v('search').toLowerCase().trim()))
 let score=x=>(x.city=='Lahore'?100:0)+(visible(x)?50:0)+(hasMap(x)?20:0)+(x.start.slice(11,13)>='10'?10:0)
 const [key,dir]=v('order').split('-'),sort=sorts.find(s=>s[0]===key)
 headers.forEach((th,i)=>{
  const active=sorts[i]===sort
  if(active)th.setAttribute('aria-sort',dir==='asc'?'ascending':'descending')
  else th.removeAttribute('aria-sort')
  th.firstChild.title=sorts[i][active?dir==='asc'?2:1:sorts[i][0]==='seats'?2:1]
 })
 function compare(a,b){
  if(!sort)return score(b)-score(a)
  const x=sort[3](a),y=sort[3](b)
  if(x==null||y==null)return Number(x==null)-Number(y==null)
  return (dir==='desc'?-1:1)*(typeof x==='number'?x-y:collator.compare(x,y))
 }
 filtered.sort((a,b)=>compare(a,b)||a.start.localeCompare(b.start))
 document.querySelector('.scroll').scrollTop=0;glide($('list'),[{opacity:.45},{opacity:1}],270)
 const num=(n,label,plural=label+'s')=>n+' '+(n===1?label:plural)
 $('summary').textContent=[num(filtered.length,'show'),num(uniq(filtered.map(x=>x.venue)).length,'cinema'),num(uniq(filtered.map(x=>x.city)).length,'city','cities')].join(' · ')
 $('list').innerHTML=filtered.map(x=>`<tr data-show="${x.id}" tabindex="-1"><td>${x.city}</td><td><strong>${E(x.venue)}</strong><small>${E(x.screen)}</small></td><td>${dt(x)}<small>${hr(x)}</small></td><td>${x.fmt}<small>${x.lang}</small></td><td>${cost(x)}<small>${E(tiers(x))}</small></td><td><strong class="${!x.count?'unlisted':x.count<=5?'limit':'remaining'}">${x.count??'Unlisted'}</strong>${x.cap?' / '+x.cap:''}${x.count!=x.left?'<small>Schedule · '+x.left+'</small>':''}</td><td><button class="${hasMap(x)?'map':''}" data-id="${x.id}">${hasMap(x)?'3D map':'Details'}</button></td><td><a target="_blank" rel="noopener" href="${E(x.link)}">Cinema ↗</a></td></tr>`).join('')||'<tr class="no-result"><td colspan="8">No matches. Try changing your filters.</td></tr>'
 $('note').innerHTML='Seats left / mapped seats · Unlisted means no public figure. <button class="link" id="clear">Clear filters</button>';$('clear').onclick=()=>{filterReset();table()}
 if(t&&filtered.length&&!filtered.includes(t))show(filtered[0],true)
 else syncShow()
}
const scrollBox=document.querySelector('.scroll')
const tableHead=scrollBox.querySelector('thead')
const marks=new Map()
let focusRow,viewPending=false
new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting&&viewPending)mount()
}).observe($('room'))
function drawPreview(x){
 const canvas=$('mini')
 canvas.hidden=!x.rows
 if(!x.rows)return
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 c.clearRect(0,0,w,h)
 const pitch=Math.min((w-10)/Math.max(...x.rows.map(r=>r[1].length)),(h-20)/x.rows.length,22)
 const stepY=Math.min(22,(h-18)/x.rows.length)
 c.beginPath();c.moveTo(w*.22,7);c.quadraticCurveTo(w*.5,-1,w*.78,7);c.lineWidth=3;c.strokeStyle='#8bf4af';c.stroke()
 x.rows.forEach(([name,row],j)=>row.forEach(([n,open],i)=>{
  const sz=Math.min(pitch,stepY)*.78
  const left=(w-row.length*pitch)/2+i*pitch+(pitch-sz)/2
  c.fillStyle=picked.some(s=>s.key===name+'-'+n)?'#ffd071':open?'#62ee99':'#405c51'
  c.beginPath();c.roundRect(left,15+j*stepY,sz,sz*.88,sz*.2);c.fill()
 }))
}
function revealRow(){
 if(!focusRow)return
 const {top,bottom}=focusRow.getBoundingClientRect()
 const box=scrollBox.getBoundingClientRect()
 const start=box.top+tableHead.offsetHeight,end=box.bottom-2
 if(top<start)scrollBox.scrollTop+=Math.floor(top-start)
 else if(bottom>end)scrollBox.scrollTop+=Math.ceil(bottom-end)
}
function syncShow(){
 const i=filtered.indexOf(t)
 if(focusRow){focusRow.removeAttribute('aria-current');focusRow.tabIndex=-1}
 focusRow=i<0?null:$('list').rows[i]
 $('current').hidden=!filtered.length||!t
 $('walk').hidden=!t||!filtered.length
 if(!filtered.length||!t)return
 if(focusRow){focusRow.setAttribute('aria-current','true');focusRow.tabIndex=0}
 $('position').textContent=i<0?'Filtered shows':'Show '+(i+1)+' / '+filtered.length
 document.querySelectorAll('[data-step]').forEach(b=>b.disabled=i>=0&&(i+Number(b.dataset.step)<0||i+Number(b.dataset.step)>=filtered.length))
 $('index').textContent=i<0?'Outside current filters':'Selected · '+(i+1)+' of '+filtered.length
 $('nowCinema').textContent=t.venue+' · '+t.city
 $('nowTime').textContent=[dt(t),hr(t),t.screen,t.fmt,t.lang].filter(Boolean).join('  ·  ')
 $('nowCost').innerHTML='<strong>'+(isFinite(low(t))?'PKR '+cost(t):'Price unlisted')+'</strong><span class="'+(!t.count?'unlisted':t.count<=5?'limit':'remaining')+'">'+(t.count==null?'Count unlisted':t.count===0?'Sold out':t.count+' seats left')+'</span>'
 $('openShow').textContent=t.rows?'View seats':'View details'
 shift($('nowTime'));shift($('nowCost'));shift($('mini'));drawPreview(t)
 revealRow()
}
function focusCurrent(){
 if(!focusRow)return
 focusRow.focus({preventScroll:true})
 revealRow()
}
function locate(){
 if($('room').classList.contains('full'))$('room').classList.remove('full')
 if(t&&filtered.length&&!filtered.includes(t))show(filtered[0])
 $('shows').scrollIntoView({block:'start'})
 focusCurrent()
}
function openViewer(){
 if(viewPending)mount()
 window.scrollTo(0,0)
 $('room').tabIndex=-1
 $('room').focus({preventScroll:true})
}
function selectAt(i,fromTable){
 const x=filtered[i]
 if(!x)return
 if(x!==t)show(x,fromTable)
 if(fromTable){
  focusCurrent()
  const strip=$('current').getBoundingClientRect(),box=scrollBox.getBoundingClientRect()
  if(strip.top<0||box.bottom>innerHeight){
   if($('shows').getBoundingClientRect().height<=innerHeight)$('shows').scrollIntoView({block:'start'})
   else $('current').scrollIntoView({block:'start'})
  }
 }
}
function step(delta,fromTable){
 const i=filtered.indexOf(t)
 selectAt(i<0?(delta>0?0:filtered.length-1):Math.min(filtered.length-1,Math.max(0,i+delta)),fromTable)
}
$('list').onclick=e=>{
 if(e.target.closest('a'))return
 const row=e.target.closest('tr[data-show]')
 if(!row)return
 selectAt(row.sectionRowIndex,true)
 if(e.target.closest('button'))openViewer()
}
$('openShow').onclick=openViewer
$('position').onclick=locate
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step,!!b.closest('#shows')))
document.querySelector('nav a[href="#shows"]').onclick=e=>{e.preventDefault();locate()}
document.querySelector('nav a[href="#explore"]').onclick=e=>{e.preventDefault();openViewer()}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||$('info').open||!filtered.length||!t)return
 const target=e.target
 if(target.matches('input,textarea,select')||target.isContentEditable){
  if(target===$('search')&&e.key==='Enter'){e.preventDefault();locate()}
  return
 }
 const full=$('room').classList.contains('full')
 const inTable=!full&&(target.closest('#shows')||$('shows').getBoundingClientRect().top<innerHeight*.45)
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault()
  step(e.key==='ArrowDown'?1:-1,!!inTable)
 }else if(inTable&&['Home','End'].includes(e.key)){
  e.preventDefault();selectAt(e.key==='Home'?0:filtered.length-1,true)
 }else if(e.key==='Enter'&&!target.closest('button,a')){
  e.preventDefault()
  if(inTable)openViewer()
  else locate()
 }
})

$('export').onclick=()=>{let lines=[['City','Cinema','Screen','Start PKT','Format','Language','PKR tiers','Seats left','Mapped seats','Schedule count','Available seats','Cinema link'],...filtered.map(x=>[x.city,x.venue,x.screen,x.start,x.fmt,x.lang,tiers(x),x.count,x.cap,x.left,x.rows?.flatMap(([n,r])=>r.filter(s=>s[1]).map(s=>n+'-'+s[0])).join(' '),x.link])];let a=document.createElement('a');a.download='Seatwave.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
filterReset();$('nshows').textContent=shows.length;document.querySelector('.filters').oninput=table;table()
const sectionNav=()=>{const bottom=$('shows').getBoundingClientRect().top<innerHeight*0.43||scrollY+innerHeight>=document.documentElement.scrollHeight-3;document.querySelectorAll('nav a').forEach((el,i)=>el.classList.toggle('on',bottom===!!i))}
window.addEventListener('scroll',sectionNav,{passive:true})
import './overture.js'
document.fonts.load('700 80px O').finally(()=>{
 show(shows.find(x=>x.sid=='110873')||good(shows))
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new Event('seatwave-ready'))))
})
