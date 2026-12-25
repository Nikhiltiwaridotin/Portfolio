const repository='/repos/Nikhiltiwaridotin/Portfolio'
let token='',base='',tree,prepared,db,lockTimer
const uploads=new Map(),urls=new Map()
const mediaPath=/^\/media\/[0-9a-f-]{36}\.(webp|png|pdf)$/
const fail=message=>{throw Error(message)}
async function github(path,method='GET',body){
 if(!token)fail('Session ended. Sign in again.')
 const response=await fetch('https://api.github.com'+path,{
  method,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
  headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)
 })
 if(!response.ok){
  if(response.status===401)fail('Invalid or expired token. Create a new token in GitHub.')
  if([403,404].includes(response.status))fail('Check Portfolio access, Contents read and write, and GitHub rate limits.')
  if([409,422].includes(response.status))fail('GitHub rejected the update. Back up your draft and reload before retrying.')
  fail('GitHub returned '+response.status+'. Check the repository before retrying.')
 }
 return response.json()
}
const git=(path,body)=>github(repository+'/git/'+path,body?'POST':'GET',body)
const head=async()=>(await git('ref/heads/main')).object.sha
const bytes64=bytes=>{
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const indexTree=t=>new Map(t.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]))
async function readContent(){
 const hash=tree.get('studio/content.json')
 if(!hash)fail('Studio content is missing. Reload after deployment finishes.')
 const blob=await git('blobs/'+hash)
 return upgrade(JSON.parse(new TextDecoder().decode(decode(blob.content))))
}
function storeDraft(write,value){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('workspace',write?'readwrite':'readonly')
  const store=tx.objectStore('workspace')
  const req=write?store.put(value,'draft'):store.get('draft')
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(Error(tx.error?.name==='QuotaExceededError'?'Browser storage full. Export a backup before leaving.':'Draft storage unavailable. Export a backup before leaving.'))
 })
}
async function storage(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('nt-portfolio',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('workspace')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(Error('Allow site storage to save drafts.'))
 })
}
function resolveMedia(path){
 if(!mediaPath.test(path))return ''
 if(!uploads.has(path))return path
 if(!urls.has(path))urls.set(path,URL.createObjectURL(uploads.get(path)))
 return urls.get(path)
}
function resetMedia(){
 for(const url of urls.values())URL.revokeObjectURL(url)
 urls.clear();uploads.clear()
}
async function attach(file,pdf){
 if(!file.size||file.size>15*1024*1024)fail('Choose a file below 15 MB.')
 if(pdf){
  if(!(await file.slice(0,5).text()).startsWith('%PDF-')||!(await file.slice(-1024).text()).includes('%%EOF'))fail('Choose a complete PDF.')
  // Snapshot the bytes now so changing or moving the original cannot break the draft.
  file=new File([await file.arrayBuffer()],file.name||'Résumé.pdf',{type:'application/pdf'})
 }else{
  if(!['image/webp','image/jpeg','image/png'].includes(file.type))fail('Choose a WebP, JPG or PNG image.')
  const img=await createImageBitmap(file)
  if(img.width*img.height>40000000){img.close();fail('Choose an image under 40 megapixels.')}
  const scale=Math.min(1,2200/img.width,2400/img.height)
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  img.close()
  file=await new Promise(r=>canvas.toBlob(r,'image/webp',.94))
  if(!file||!['image/webp','image/png'].includes(file.type)||file.size>15*1024*1024)fail('Could not export the image. Try a smaller photo.')
 }
 const path='/media/'+crypto.randomUUID()+(pdf?'.pdf':file.type==='image/png'?'.png':'.webp')
 uploads.set(path,file)
 return path
}
async function fileBytes(path){
 if(uploads.has(path))return new Uint8Array(await uploads.get(path).arrayBuffer())
 const sha=tree.get(path.slice(1))
 if(!sha)fail('Missing file. Please reattach '+path)
 return decode((await git('blobs/'+sha)).content)
}
async function save(){
 const media=new Map()
 const referenced=new Set(JSON.stringify(data).match(/\/media\/[a-f0-9-]{36}\.(pdf|webp|png)/g)||[])
 for(const [path,file] of uploads){
  if(referenced.has(path))media.set(path,{bytes:await file.arrayBuffer(),type:file.type,name:file.name})
 }
 await storeDraft(true,{base,data,uploads:media})
 draftPending=false
}
function loadUploads(saved){
 for(const [path,item] of saved.uploads){
  // Older drafts already contain Blobs.
  const file=item instanceof Blob?item:item.name?new File([item.bytes],item.name,{type:item.type}):new Blob([item.bytes],{type:item.type})
  uploads.set(path,file)
 }
}
async function prepare(){
 prepared=null
 const {site,used}=prepareData(upgrade(structuredClone(data)))
 for(const path of used)if(!uploads.has(path)&&!tree.has(path.slice(1)))fail('Please reattach '+path)
 const files=await generate(site)
 prepared={files,used,source:JSON.stringify(data)}
 try{await save()}catch{
  draftPending=true
  return {warning:'Preview ready · Draft not saved locally. Export a backup before leaving.'}
 }
}
async function publishSite(){
 if(!prepared||prepared.source!==JSON.stringify(data))fail('Prepare your latest changes first.')
 if(await head()!==base)fail('Another device published changes. Export a backup and reload. Nothing was overwritten.')
 const parent=await git('commits/'+base)
 const changes=[]
 const add=(path,sha)=>changes.push({path,mode:'100644',type:'blob',sha})
 for(const path of prepared.used){
  if(!uploads.has(path))continue
  status('Uploading selected media…')
  const content=bytes64(await fileBytes(path))
  add(path.slice(1),(await git('blobs',{content,encoding:'base64'})).sha)
 }
 for(const [path,content] of prepared.files)changes.push({path,mode:'100644',type:'blob',content})
 for(const path of tree.keys()){
  const oldPage=/^(work\/[a-z0-9-]+|resume)\/index\.html$/.test(path)
  if(oldPage&&!prepared.files.has(path)||mediaPath.test('/'+path)&&!prepared.used.has('/'+path))add(path,null)
 }
 status('Committing website…')
 const next=await git('trees',{base_tree:parent.tree.sha,tree:changes})
 if(next.sha===parent.tree.sha)fail('This version is already published.')
 const commit=await git('commits',{message:'Publish portfolio from browser Studio',tree:next.sha,parents:[base]})
 await github(repository+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
 base=commit.sha
 for(const change of changes){
  if(change.sha===null)tree.delete(change.path)
  else tree.set(change.path,change.sha||next.tree.find(x=>x.path===change.path)?.sha)
 }
 prepared=null
 draftPending=false
 await save().catch(()=>alert('Published successfully. Local draft could not be saved. Export a backup.'))
 return base
}
function drawNetwork(document){
/* STILL */
}
function preview(frame){
 if(!prepared||dirty){frame.hidden=true;el(main,'p','Prepare site to see your edits here.');return}
 const container=frame.parentNode
 const select=el(el(container,'label','Preview page'),'select')
 container.insertBefore(select.parentElement,frame)
 const refresh=()=>{
  let html=prepared.files.get(select.value)
  for(const path of prepared.used)html=html.replaceAll(path,mediaURL(path))
  html=html.replace('<link rel="stylesheet" href="/'+resources.css+'">',()=>'<style>'+resources.styles.replaceAll('url(./','url(/assets/')+'</style>')
  frame.setAttribute('sandbox','allow-same-origin')
  frame.onload=()=>{
   const doc=frame.contentDocument
   if(!doc)return
   const network=doc.querySelector('.ecosystem')
   if(network){
    network.dataset.motion='Off'
    drawNetwork(doc)
   }
   doc.querySelector('object')?.remove()
   const contact=doc.querySelector('.mailOptions')
   if(contact)contact.open=true
  }
  frame.srcdoc=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace('</head>','<style>canvas{aspect-ratio:12/11}a{pointer-events:none}</style></head>')
 }
 for(const path of prepared.files.keys())if(path.endsWith('index.html'))el(select,'option',path==='index.html'?'Homepage':path.replace('index.html','')).value=path
 select.onchange=refresh
 refresh()
}
async function exportData(kind){
 let file
 if(kind==='backup'){
  const assets={}
  for(const path of new Set(JSON.stringify(data).match(/\/media\/[a-f0-9-]{36}\.(pdf|webp|png)/g)||[]))assets[path]=bytes64(await fileBytes(path))
  file=new Blob([JSON.stringify({version:1,data,assets})],{type:'application/json'})
 }else{
  if(!prepared||dirty)fail('Prepare site first.')
  const files=Object.fromEntries([...prepared.files].filter(([k])=>!k.startsWith('studio/')).map(([k,v])=>[k,strToU8(v)]))
  for(const path of prepared.used)files[path.slice(1)]=await fileBytes(path)
  for(const key of tree.keys())if(/^assets\/[\w.-]+\.woff2$|^(robots\.txt|share\.png)$/.test(key)){
   const r=await fetch('/'+key)
   if(!r.ok)fail('Could not load '+key)
   files[key]=new Uint8Array(await r.arrayBuffer())
  }
  file=new Blob([zipSync(files)],{type:'application/zip'})
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download=kind==='backup'?'Private-Studio.json':'GitHub-Pages.zip'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function restore(file){
 if(file.size>100*1024*1024)fail('Choose a backup below 100 MB.')
 const backup=JSON.parse(await file.text())
 if(backup.version!==1||!Array.isArray(backup.data?.work)||!Array.isArray(backup.data.socials))fail('Invalid backup.')
 let json=JSON.stringify(backup.data)
 for(const [path,encoded] of Object.entries(backup.assets)){
  if(!mediaPath.test(path))fail('Invalid media path.')
  const pdf=path.endsWith('.pdf')
  const next=await attach(new Blob([decode(encoded)],{type:pdf?'application/pdf':path.endsWith('.png')?'image/png':'image/webp'}),pdf)
  json=json.replaceAll(path,next)
 }
 return upgrade(JSON.parse(json))
}
async function route(key,body){
 switch(key){
  case 'image':case 'pdf':return attach(body,key==='pdf')
  case 'save':return save()
  case 'prepare':return prepare()
  case 'publish':return publishSite()
  case 'restore':return restore(body)
  case 'library':return [...new Set([...tree.keys()].map(k=>'/'+k).filter(k=>mediaPath.test(k)).concat([...uploads.keys()]))]
  default:fail('Unsupported action.')
 }
}
function logout(){
 token='';dirty=false;draftPending=false;busy=false;resetMedia();location.reload()
}
window.pagesStudio={api:route,mediaURL:resolveMedia,preview,download:exportData,logout,filename:path=>uploads.get(path)?.name}
$('#preview').onclick=()=>jump('Device preview')
function resetLock(){
 clearTimeout(lockTimer)
 if(token)lockTimer=setTimeout(async()=>{
  if(busy)return resetLock()
  if(dirty||draftPending){try{await save()}catch{token='';alert('Local save failed. Export a backup before closing this tab.');return}}
  logout()
 },1800000)
}
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,resetLock)
$('#login').onsubmit=async event=>{
 event.preventDefault()
 if(busy||!db)return
 const saving=!unlocking&&$('#remember').checked
 const pass=unlocking?$('#password').value:$('#newPass').value
 const field=$('#token')
 const input=field.value.trim()
 const msg=$('#message')
 if(saving&&(pass.length<14||!pass.trim()||pass.trim().startsWith('github_pat_'))){
  msg.textContent='Choose a separate Studio password of at least 14 characters.';return
 }
 if(saving&&pass!==$('#confirmPass').value){msg.textContent='Studio passwords do not match.';return}
 if(!unlocking&&!input.startsWith('github_pat_')){msg.textContent='Use a fine-grained GitHub token, not your GitHub password.';return}
 busy=true;$('#login').inert=true;$('#enter').disabled=true
 field.value=$('#password').value=''
 msg.textContent=unlocking?'Unlocking Studio…':'Checking GitHub access…'
 try{
  if(window.top!==window.self)fail('Open Studio in its own tab.')
  token=unlocking?await openToken(pass):input
  if((await github('/user')).id!==122506536)fail('Sign in with the portfolio owner account.')
  if(!(await github(repository)).permissions?.push)fail('This account cannot edit Portfolio.')
  base=await head()
  const listing=await git('trees/'+base+'?recursive=1')
  if(listing.truncated)fail('Repository listing incomplete.')
  tree=indexTree(listing)
  data=await readContent()
  const saved=await storeDraft(false)
  if(saved&&saved.base===base){
   data=upgrade(saved.data)
   loadUploads(saved)
  }
  if(saving)await rememberToken(pass)
  $('#login').reset()
  $('#logout').textContent=unlocking||saving?'Lock Studio':'Sign out'
  $('#login').hidden=true;$('header').hidden=false;main.hidden=false
  document.body.classList.remove('locked')
  draw()
  status(saved&&saved.base!==base?'Loaded newer GitHub version. Older draft available in Export & backup.':'Connected · drafts saved on this device')
  if(saved){
   const exportTab=tabs['Export & backup'],render=exportTab[2]
   exportTab[2]=()=>{render();button(main,'Load draft from last sign-in',()=>{
    if(!confirm('Replace the editor with the previous local draft? Review all changes before publishing.'))return
    resetMedia();data=upgrade(structuredClone(saved.data));loadUploads(saved)
    changed();jump('Dashboard')
   })}
  }
  resetLock()
 }catch(e){token='';msg.textContent=e.message}
 finally{busy=false;$('#login').inert=false;$('#enter').disabled=false}
}
