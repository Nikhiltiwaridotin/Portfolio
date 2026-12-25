(()=>{
const el=document.querySelector('.ecosystem'),canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d')
if(!ctx)return
const btn=el.querySelector('button'),media=matchMedia('(prefers-reduced-motion: reduce)')
const tau=Math.PI*2, {sin,cos}=Math
const palette=getComputedStyle(el)
const tone=name=>palette.getPropertyValue('--'+name).trim()
let blue,ink,paper,rgb
function colors(){
 blue=tone('blue');ink=tone('ink');paper=tone('paper')
 rgb=[1,3,5].map(i=>parseInt(blue.slice(i,i+2),16)).join(',')
}
colors()
const labels=['Strategy','Technology','Performance','Customers','Processes','People']
const speed=el.dataset.motion==='Gentle'?.5:1
const points=Array.from({length:500},(_,i)=>{
 const y=(i+.5)/250-1,r=Math.sqrt(1-y*y),a=i*2.399963
 return [r*cos(a),y,r*sin(a)]
})
const links=points.map(([x,y,z],i)=>points.flatMap(([a,b,c],j)=>j>i&&(x-a)**2+(y-b)**2+(z-c)**2<.032?[j]:[]))
function dot(x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill()
}
function line(a,b,color,w=1){
 ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
}
let dx=0,dy=0,tx=0,ty=0
const decision=el.querySelector('.decision')
const story=[
 ['Example · 01','Why are customers leaving?'],
 ['Check · 02','Are onboarding delays a factor?'],
 ['Pilot · 03','Test a first-week check-in.']
]
let current=-1
function draw(t){
 const index=(media.matches||el.dataset.motion==='Off')?2:Math.floor(t*3)
 if(current!==index){
  current=index
  decision.querySelector('small').textContent=story[index][0]
  const title=decision.querySelector('strong')
  title.textContent=story[index][1]
  if(!paused)title.animate([{opacity:0},{opacity:1}],{duration:450})
 }
 const k=t*tau
 dx+=(tx-dx)*.06;dy+=(ty-dy)*.06
 ctx.setTransform(2,0,0,2,600,550);ctx.clearRect(-300,-275,600,550)
 const a=k+dx*.32,b=.34+dy*.24+.09*sin(k)
 const sphere=points.map(([x,y,z])=>{
 const u=x*cos(a)-z*sin(a),v=x*sin(a)+z*cos(a)
 const depth=v*cos(b)-y*sin(b),s=164/(1-depth*.14)
 return [u*s,(y*cos(b)+v*sin(b))*s,depth]
 })
 for(let i=0;i<3;i++){
 ctx.beginPath();ctx.ellipse(0,0,209+i*12,95+i*24,i*1.05+.14*sin(k),0,tau)
 ctx.strokeStyle=blue+'37';ctx.lineWidth=1;ctx.stroke()
 }
 const nodes=labels.map((_,i)=>{
 const q=i*tau/6-Math.PI/2+.033*sin(k+i)
 return [cos(q)*194+dx*9,sin(q)*184+dy*9]
 })
 sphere.forEach((p,i)=>{
 const front=p[2]>0
 for(const j of links[i])line(p,sphere[j],front?blue+'28':blue+'10',.75)
 dot(p[0],p[1],1.35+p[2]*.86,front?blue+'af':blue+'60')
 })

 nodes.forEach((p,i)=>{
 line(p,nodes[(i+1)%6],blue+'44')
 const focus=(.5+.5*cos(k-i*tau/6))**8
 line(p,[0,0],'rgba('+rgb+','+(.18+.7*focus)+')',1.1+focus*1.6)
 line(p,nodes[(i+2)%6],'rgba('+rgb+','+.54*focus+')',1.3)
 const strength=(.5+.5*cos(k-i*tau/6))**6
 for(let n=0;n<3;n++){
 const f=1-((t*3+n/3+i/6)%1)
 dot(p[0]*f,p[1]*f,2.8,'rgba('+rgb+','+(.35+.65*strength)*sin(Math.PI*f)+')')
 }
 dot(...p,13+9*strength,blue+'1c')
 dot(...p,7,'white');dot(...p,5,blue)
 const x=cos(i*tau/6-Math.PI/2)*219,y=sin(i*tau/6-Math.PI/2)*235
 ctx.font='600 '+(canvas.clientWidth<400?21:17)+'px "Manrope Variable",Arial'
 ctx.textBaseline='middle';ctx.textAlign='center'
 const w=ctx.measureText(labels[i]).width+18
 if(document.documentElement.dataset.theme==='dark')ctx.clearRect(x-w/2,y-14,w,28)
 else{ctx.fillStyle=paper;ctx.fillRect(x-w/2,y-14,w,28)}
 ctx.fillStyle=strength>.6?blue:ink;ctx.fillText(labels[i],x,y)
 })
}
let reduced=media.matches,paused=reduced||el.dataset.motion==='Off',visible=true,id,last=0,elapsed=0
function updatePreference(){
 if(reduced===media.matches)return false
 reduced=media.matches
 paused=reduced||el.dataset.motion==='Off'
 sync()
 return true
}
function tick(now){
 if(updatePreference()||paused)return
 if(now-last>=15){elapsed+=Math.min(64,now-last)*speed;last=now;draw(elapsed%18000/18000)}
 id=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(id)
 canvas.dataset.state=paused?'paused':'playing'
 btn.hidden=el.dataset.motion==='Off'
 btn.textContent=paused?'▷':'Ⅱ'
 btn.setAttribute('aria-label',paused?'Play animation':'Pause animation')
 last=performance.now();draw(elapsed%18000/18000)
 if(!paused&&visible&&!document.hidden)id=requestAnimationFrame(tick)
}
document.addEventListener('themechange',()=>{colors();sync()})
btn.onclick=()=>{paused=!paused;sync()}
media.addEventListener('change',updatePreference)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas)
document.addEventListener('visibilitychange',()=>{if(!updatePreference())sync()})
el.onpointermove=e=>{
 if(e.pointerType!=='mouse'||paused)return
 const rect=canvas.getBoundingClientRect()
 tx=2*(e.clientX-rect.left)/rect.width-1;ty=2*(e.clientY-rect.top)/rect.height-1
}
el.onpointerleave=()=>{tx=ty=0}
document.fonts.ready.then(sync);sync()
})()
