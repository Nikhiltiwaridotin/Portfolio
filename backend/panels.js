function jump(key){current=key;draw();window.scrollTo(0,0)}
function dashboard(){
 const stats=el(main,'div');stats.className='stats'
 for(const [label,n] of [['Projects',data.work.filter(x=>!x.draft&&!x.archived&&!['Case study','Insight'].includes(x.kind)).length],['Case studies',data.work.filter(x=>!x.draft&&!x.archived&&x.kind==='Case study').length],['Drafts',data.work.filter(x=>x.draft&&!x.archived).length]]){
 const card=el(stats,'div');el(card,'b',n);el(card,'small',label)
 }
 el(main,'h2','Quick actions')
 const tools=el(main,'div');tools.className='tools'
 for(const [label,key] of [['Manage projects','Projects & cases'],['Update portrait','About & skills'],['Upload résumé','Résumé'],['Write an insight','Insights']])button(tools,label,()=>jump(key))
 el(main,'h2','Portfolio checklist')
 for(const [name,ready] of [['About portrait',data.photo],['Résumé PDF',data.resume],['Project screenshots',data.work.some(x=>x.image)],['Public email',data.email]]){
 const row=el(main,'div');row.className='check';el(row,'b',name);el(row,'span',ready?'Added':'Optional')
 }
 el(main,'p','Last workspace save: '+(localStorage.lastSave||'No save in this browser'))
}
function relatedProject(d,x){
 const select=el(el(d,'label','Related project'),'select')
 el(select,'option','No linked project').value=''
 for(const item of data.work.filter(x=>x.slug&&!x.archived&&x.kind!=='Insight'))el(select,'option',item.title+(item.draft?' (draft)':'')).value=item.slug
 select.value=x.caseSlug||''
 select.onchange=()=>{x.caseSlug=select.value;changed()}
}
function library(box,pdf,select){
 button(box,'Choose from library',()=>run(async()=>{
 const area=el(box,'div');area.className='library'
 const paths=(await api('library')).filter(x=>x.endsWith('.pdf')===pdf)
 if(!paths.length)el(area,'p','No uploads yet.')
 for(const path of paths){
 const b=button(area,pdf?'PDF · '+path.slice(7,15):'',()=>select(path))
 if(!pdf){const img=el(b,'img');img.src=mediaURL(path);img.alt='Select '+path.slice(7,15)}
 }
 button(area,'Close',()=>area.remove())
 }))
}
function venturePanel(){
 const x=data.experience.find(x=>x.venture)
 if(!x)return button(main,'Add initiative',()=>{data.experience.push({...block(),venture:true,link:'',caseSlug:''});changed();draw()})
 sectionFields(main,x)
 field(main,x,'link','Company website')
 relatedProject(main,x)
 file(main,data,'logo','Company logo')
}
function previewPanel(){
 const tools=el(main,'div');tools.className='tools'
 const frame=el(main,'iframe');frame.title='Local portfolio preview';if(window.pagesStudio)window.pagesStudio.preview(frame);else frame.src='/preview/'
 for(const [label,size] of [['Desktop','100%'],['Tablet','768px'],['Mobile','390px']])button(tools,label,()=>{frame.width=size;frame.style.width=size})
 frame.width='100%'
}
function download(kind){
 if(window.pagesStudio)return run(()=>window.pagesStudio.download(kind))
 run(async()=>{
 const r=await fetch('/'+kind,{method:'POST',headers:{'X-Studio':'1'},body:JSON.stringify(data)})
 if(!r.ok)throw Error((await r.json()).error)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await r.blob())
 a.download=kind==='backup'?'Private-Studio.json':'GitHub-Pages.zip'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
}
function exportPanel(){
 button(main,'Download public ZIP',()=>download('export'))
 if(window.pagesStudio)el(main,'p','The ZIP contains the portfolio only. Open the editor on this domain to publish changes.')
 el(main,'h2','Private workspace')
 el(main,'p','Backups include drafts and attached media. Keep them off GitHub. Restore only your own backup.')
 button(main,'Back up content',()=>download('backup'))
 const input=el(el(main,'label','Restore from JSON'),'input')
 input.type='file';input.accept='.json'
 input.onchange=()=>run(async()=>{
 if(!input.files.length||!confirm('Replace the current editor contents? Save draft to keep the restored version.'))return
 const restored=await api('restore',input.files[0])
 data=restored;changed();jump('Dashboard')
 })
}
function extras(){
 return {Dashboard:['Welcome, '+data.name.split(' ')[0]+'.','Manage your public portfolio and private drafts.',dashboard],
 'ProbFixora':['Independent initiative','Manage the dedicated company section.',venturePanel],
 'Insights':['Insights','Insights are optional articles about business problems or lessons learned. The section stays hidden until you publish one.',()=>{
 button(main,'+ Write an insight',()=>{jump('Projects & cases');main.querySelectorAll('button').item(main.querySelectorAll('button').length-1).click();const item=data.work.at(-1);item.kind='Insight';item.body=[{title:'Perspective',text:''}];draw();const d=main.querySelectorAll(':scope > div > details');d[d.length-1].open=true;d[d.length-1].scrollIntoView({block:'center'})})
 for(const x of data.work.filter(x=>x.kind==='Insight'))el(main,'p',summary(x))
 button(main,'Edit articles',()=>jump('Projects & cases'))
 }],
 'Social links':['Social links','Keep your primary profile named LinkedIn for the contact button.',()=>list(main,data.socials,'profile',()=>({title:'',link:'',enabled:true}),(d,x)=>{field(d,x,'title','Platform');field(d,x,'link','HTTPS address');field(d,x,'enabled','Show publicly','checkbox')})],
 'Media library':['Media library','Uploaded files stay in this workspace until attached to included content.',()=>run(async()=>{
 const area=el(main,'div');area.className='library'
 const paths=await api('library')
 if(!paths.length)el(area,'p','Upload images or PDFs in an editor to see them here.')
 for(const path of paths){
 const a=el(area,'a',path.endsWith('pdf')?'PDF · '+path.slice(7,15):'');a.href=mediaURL(path);a.target='_blank';a.rel='noopener'
 if(!path.endsWith('pdf'))el(a,'img').src=path
 }
 })],
 'Device preview':['Device preview',window.pagesStudio?'Check page layout and content. Animation and links are disabled in this preview.':'Prepare site first. The full desktop preview opens via Preview in the header.',previewPanel],
 'Export & backup':['Export & backup','The public ZIP includes the last prepared site only. Prepare and preview it after editing.',exportPanel]}
}