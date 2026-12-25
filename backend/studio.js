const $=s=>document.querySelector(s)
const mediaURL=path=>window.pagesStudio?.mediaURL(path)??path
const main=$('section')
let data,current='Dashboard',dirty=false,busy=false,draftPending=false
function status(message,failed=false){
 $('output').textContent=message
 $('output').classList.toggle('error',failed)
}
function changed(){$("#publish").disabled=true;dirty=true;status('Unsaved changes')}
async function api(path,body){
 if(window.pagesStudio)return window.pagesStudio.api(path,body)
 const r=await fetch('/'+path,{method:'POST',headers:{'X-Studio':'1'},body})
 if(r.status===401)throw Error('Session expired. Reload and sign in again.')
 const value=await r.json()
 if(!r.ok)throw Error(value.error)
 return value
}
async function run(fn){
 if(busy)return
 busy=true
 document.body.inert=true
 try{await fn()}catch(e){status(e.message,true)}
 finally{busy=false;document.body.inert=false}
}
function el(parent,tag,text=''){
 const node=document.createElement(tag)
 node.textContent=text
 parent.append(node)
 return node
}
function button(parent,label,action){
 const b=el(parent,'button',label)
 b.onclick=action
 return b
}
function field(parent,obj,key,label,type='text'){
 const wrap=el(parent,'label',label)
 const input=el(wrap,type==='long'?'textarea':Array.isArray(type)?'select':'input')
 if(Array.isArray(type))for(const x of type)el(input,'option',x)
 if(type==='checkbox'){
 input.type=type
 input.checked=obj[key]
 wrap.prepend(input)
 }else input.value=obj[key]||''
 input.oninput=()=>{
 obj[key]=type==='checkbox'?input.checked:input.value
 changed()
 if(key==='title'||key==='draft')parent.querySelector('summary')&&(parent.querySelector('summary').textContent=summary(obj))
 }
}
function file(parent,obj,key,label,pdf=false){
 const box=el(parent,'div')
 const show=()=>{
 box.replaceChildren()
 if(!pdf){
 const [w,h,ratio]=frames[key]
 el(box,'small',ratio+' · '+w+' × '+h+' px')
 }
 const input=el(el(box,'label',label+(pdf?' · PDF':' · JPG, PNG or WebP')+' · 15 MB max'),'input')
 input.type='file'
 input.accept=pdf?'application/pdf':'image/jpeg,image/png,image/webp'
 if(pdf){
  input.hidden=true
  input.style.display='none'
  if(obj[key]){
   const name=window.pagesStudio?.filename(obj[key])||'Résumé.pdf'
   el(box,'p','PDF attached · '+name).setAttribute('role','status')
  }
  button(box,obj[key]?'Replace PDF':'Choose PDF',()=>input.click())
 }
 input.onchange=()=>run(async()=>{
 const f=input.files[0]
 if(!f)return
 if(f.size>15*1024*1024)throw Error('Choose a file under 15 MB.')
 status('Processing upload…')
 obj[key]=await api(pdf?'pdf':'image',f)
 if(key==='photo')Object.assign(data,{photoX:50,photoPosition:50,photoZoom:100})
 changed();show()
 })
 library(box,pdf,path=>{obj[key]=path;if(key==='photo')Object.assign(data,{photoX:50,photoPosition:50,photoZoom:100});changed();show()})
 if(obj[key]){
 if(!pdf)frameEditor(box,obj,key,show)
 const tools=el(box,'div');tools.className='tools'
 const a=el(tools,'a','View file ↗')
 a.href=mediaURL(obj[key]);a.target='_blank';a.rel='noopener'
 button(tools,'Remove file',()=>{obj[key]='';changed();show()})
 }
 }
 show()
}
const summary=o=>o.archived?'Archived · '+o.title:(o.draft?'Draft · ':'')+(o.title||'Untitled')
const block=()=>({title:'',text:''})
function list(parent,items,label,create,render){
 const area=el(parent,'div')
 function draw(open){
 area.replaceChildren()
 items.forEach((item,i)=>{
 const d=el(area,'details')
 el(d,'summary',summary(item))
 d.open=item===open
 const tools=el(d,'div');tools.className='tools'
 function move(j){items.splice(i,1);items.splice(j,0,item);changed();draw(item)}
 if(i)button(tools,'Move up',()=>move(i-1))
 if(i<items.length-1)button(tools,'Move down',()=>move(i+1))
 if(items===data.work){
 button(tools,'Duplicate',()=>{const copy=structuredClone(item);copy.title+=' copy';copy.slug+='-copy';copy.draft=true;copy.archived=false;items.splice(i+1,0,copy);changed();draw(copy)})
 button(tools,item.archived?'Restore':'Archive',()=>{item.archived=!item.archived;changed();draw(item)})
 }
 button(tools,'Remove',()=>{if(confirm('Remove '+summary(item)+'?')){items.splice(i,1);changed();draw()}})
 render(d,item)
 })
 button(area,'+ Add '+label,()=>{
 const item=create();items.push(item);changed();draw(item)
 area.querySelector('details[open]').scrollIntoView({block:'center'})
 })
 }
 draw()
}
function sectionFields(parent,item){
 field(parent,item,'title','Heading')
 field(parent,item,'text','Details','long')
}
let tabs={
 Homepage:['Your first impression','Manage the introduction and network animation. The portrait appears in About.',()=>{
 for(const [k,label] of Object.entries({name:'Full name',initials:'Monogram',focus:'Professional focus',headline:'Headline',accent:'Italic line',intro:'Introduction'}))field(main,data,k,label,k==='intro'?'long':'text')
 field(main,data,'motion','Network animation',['Standard','Gentle','Off'])
 }],
 'Projects & cases':['Projects & cases','Included projects appear in list order. Clear Draft only to include an entry. Unchecking homepage visibility still creates a public URL. Keep incomplete work in draft. Remove unused sections and only include results you can verify.',()=>{
 list(main,data.work,'project or case study',()=>({draft:true,featured:true,date:'',tools:'',links:[],kind:'Project',type:'',title:'',intro:'',slug:'',link:'',image:'',alt:'',pdf:'',body:['Business context','Problem','Data and method','Findings','Recommendations','Impact and limitations'].map(title=>({title,text:''}))}),(d,x)=>{
 field(d,x,'draft','Draft only · exclude from website','checkbox')
 field(d,x,'title','Title')
 field(d,x,'kind','Format',['Project','Internship project','Case study','Insight','Custom'])
 const select=d.lastElementChild.querySelector('select')
 field(d,x,'customKind','Custom label (up to 60 characters)')
 const custom=d.lastElementChild
 custom.querySelector('input').maxLength=60
 select.onchange=()=>{custom.hidden=select.value!=='Custom'}
 select.onchange()
 field(d,x,'featured','Show in homepage projects','checkbox')
 field(d,x,'date','Project date')
 field(d,x,'tools','Tools used')
 field(d,x,'slug','URL ending · example: retail-sales')
 field(d,x,'type','Area or tool')
 field(d,x,'intro','Business question or short summary','long')
 field(d,x,'link','Live project or repository · optional HTTPS link')
 file(d,x,'image','Dashboard or project image')
 field(d,x,'alt','Image description and caption')
 file(d,x,'pdf','Supporting report',true)
 list(d,x.links,'link',()=>({title:'',link:''}),(box,l)=>{field(box,l,'title','Link label');field(box,l,'link','HTTPS link')})
 el(d,'h2','Story')
 list(d,x.body,'section',block,sectionFields)
 })
 }],
 Résumé:['Résumé','Upload your own PDF. The preview and download use the same file. Removing the upload hides résumé links.',()=>file(main,data,'resume','Your résumé',true)],
 Experience:['Experience','Add roles and independent initiatives in the order you want them shown.',()=>list(main,data.experience,'experience',()=>({...block(),link:''}),(d,x)=>{field(d,x,'role','Position title');field(d,x,'title','Company or initiative');field(d,x,'text','Responsibilities and work','long');field(d,x,'period','Dates (optional)');field(d,x,'link','Optional HTTPS link');relatedProject(d,x)})],
 'About & skills':['About & skills','Describe your capabilities and list the tools you use.',()=>{
 file(main,data,'photo','About portrait')
 list(main,data.educationList,'education',block,sectionFields)
 field(main,data,'about','Biography and approach','long')
 el(main,'h2','Capabilities')
 list(main,data.capabilities,'capability',block,(d,x)=>{sectionFields(d,x)})
 el(main,'h2','Tools')
 list(main,data.skills,'tool',()=>({title:'',level:''}),(d,x)=>{field(d,x,'title','Tool')})
 }],
 'Google tools':['Google tools','Connect Google services without editing code. Only use IDs from your own Google accounts. These values become public when published.',googleTools],
 'Contact & search':['Contact & search','Only add an email address you want to make public. Visitors can open their email app directly.',()=>{
 button(main,'Set up Google tools',()=>jump('Google tools'))
 el(main,'p','Your public email enables Connect by email. Manage social profiles in Social links. Their icons are built in.')
 for(const [k,label] of Object.entries({contact:'Invitation',email:'Public email · optional',location:'Location',seoTitle:'Browser and search title',description:'Search description'}))field(main,data,k,label,['contact','description'].includes(k)?'long':'text')
 const advanced=el(main,'details');el(advanced,'summary','Optional link preview image');el(advanced,'p','Shown when sharing your website link. Leave empty for the default preview.')
 file(advanced,data,'share','Website preview')
 }]
}
function draw(){
 const more=extras()
 tabs={Dashboard:more.Dashboard,...tabs,...more}
 $('nav').replaceChildren();main.replaceChildren()
 for(const key of Object.keys(tabs)){
 const b=button($('nav'),key,()=>{current=key;draw();window.scrollTo(0,0)})
 if(current===key)b.setAttribute('aria-current','page')
 }
 const [title,hint,render]=tabs[current]
 el(main,'small','Portfolio / '+current)
 el(main,'h1',title);el(main,'p',hint);render()
}
for(const key of ['save','prepare'])$('#'+key).onclick=()=>run(async()=>{
 status(key==='save'?'Saving…':'Building preview…')
 const result=await api(key,JSON.stringify(data))
 $('#publish').disabled=key!=='prepare';dirty=false
 if(!result?.warning)try{localStorage.lastSave=new Date().toLocaleString()}catch{}
 if(key==='prepare'&&window.pagesStudio)jump('Device preview')
 else if(key==='prepare'&&current==='Device preview')draw()
 if(result?.warning)status(result.warning,true)
 else status(key==='save'?'Draft saved privately':'Preview ready · Review before publishing')
})
window.onbeforeunload=e=>{if(dirty||draftPending||busy){e.preventDefault();e.returnValue=''}}
if(!$('#login'))run(async()=>{data=await api('load');draw();status('Private workspace')})

$('#publish').onclick=()=>run(async()=>{
 if(dirty||!confirm('Publish the prepared website, included media and content to the public Portfolio repository? Earlier versions stay in Git history.'))return
 status('Publishing…')
 const sha=await api('publish','Publish public files')
 $('#publish').disabled=true
 status('Pushed '+sha.slice(0,7)+' · Pages may take a few minutes')
})
$('#logout').onclick=async()=>{
 if((dirty||draftPending)&&!confirm('Discard unsaved edits and sign out?'))return
 if(window.pagesStudio)return window.pagesStudio.logout()
 await fetch('/logout',{method:'POST',headers:{'X-Studio':'1'}})
 dirty=false;location.replace('/')
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
