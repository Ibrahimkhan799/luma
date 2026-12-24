const scrollBox=document.querySelector('.scroll')
const tableHead=scrollBox.querySelector('thead')
const marks=new Map()
let focusRow,viewTimeout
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
 const start=tableHead.getBoundingClientRect().bottom,end=scrollBox.getBoundingClientRect().bottom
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
 drawPreview(t)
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
 if(viewTimeout)mount()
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
