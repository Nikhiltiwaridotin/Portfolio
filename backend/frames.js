const frames={
 photo:[800,1000,'4:5'],
 image:[1600,900,'16:9'],
 logo:[800,800,'1:1'],
 share:[1200,630,'1.91:1']
}
function frameEditor(box,obj,key,refresh){
 const [w,h]=frames[key]
 const stage=el(box,'div')
 stage.className='crop '+key
 const img=el(stage,'img')
 img.alt='Current image framing'
 img.src=mediaURL(obj[key])
 const state={x:50,y:50,zoom:100}
 if(key==='photo')Object.assign(state,{x:data.photoX,y:data.photoPosition,zoom:data.photoZoom})
 let cover=true
 const controls=el(box,'div')
 const sliders=[]
 function paint(){
  if(!img.naturalWidth)return
  const scale=(cover?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight)*state.zoom/100
  const width=img.naturalWidth*scale,height=img.naturalHeight*scale
  const left=(w-width)*state.x/100,top=(h-height)*state.y/100
  Object.assign(img.style,{width:width/w*100+'%',height:height/h*100+'%',left:left/w*100+'%',top:top/h*100+'%'})
  return [left,top,width,height]
 }
 img.onload=paint
 if(img.complete)paint()
 function reset(){
  Object.assign(state,{x:50,y:50,zoom:100})
  sliders.forEach((s,i)=>s.value=i===2?100:50)
  paint()
 }
 for(const [key,label] of [['x','Horizontal position'],['y','Vertical position'],['zoom','Zoom']]){
  const s=el(el(controls,'label',label),'input')
  s.type='range';s.min=key==='zoom'?100:0;s.max=key==='zoom'?300:100;s.value=state[key]
  s.oninput=()=>{state[key]=Number(s.value);paint()}
  sliders.push(s)
 }
 const tools=el(box,'div');tools.className='tools'
 button(tools,'Fit entire image',()=>{cover=false;reset()})
 button(tools,'Fill frame',()=>{cover=true;reset()})
 button(tools,'Apply crop',()=>run(async()=>{
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  if(key!=='logo'){ctx.fillStyle='#f4f6fa';ctx.fillRect(0,0,w,h)}
  ctx.drawImage(img,...paint())
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.96))
  if(!blob)throw Error('Could not create this crop.')
  obj[key]=await api('image',blob)
  if(key==='photo')Object.assign(data,{photoX:50,photoPosition:50,photoZoom:100})
  changed();refresh();status('Crop applied. Save draft to keep it.')
 }))
 el(box,'p','Apply crop to keep slider changes. The original is still available in the media library.')
}
