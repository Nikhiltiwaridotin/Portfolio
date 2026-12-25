import {siGithub,siInstagram,siFacebook} from 'simple-icons'
import {prepareData} from './backend/content.mjs'
import {upgrade,formatOf} from './frontend/src/upgrade.mjs'
import {zipSync,strToU8} from 'fflate'

// Only compiler-generated markup and explicitly escaped JSON-LD can bypass escaping.
class Markup{constructor(html){this.html=html}}
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
async function renderValue(value){
 const v=await value
 if(v instanceof Markup)return v.html
 if(Array.isArray(v))return (await Promise.all(v.map(renderValue))).join('')
 return v==null||typeof v==='boolean'?'':escape(v)
}
async function $$render(parts,...items){
 const values=await Promise.all(items.map(renderValue))
 return new Markup(parts.reduce((s,p,i)=>s+p+(values[i]??''),''))
}
const $$unescapeHTML=value=>new Markup(value)
const $$createComponent=fn=>fn
const $$renderComponent=(ctx,name,fn,props,slots)=>fn(ctx,props,slots)
const $$renderSlot=(ctx,slot)=>slot?.()
const $$maybeRenderHead=()=>''
const $$renderHead=()=>new Markup('<link rel="stylesheet" href="/'+resources.css+'">')
const $$Astro={}
function $$addAttribute(value,key){
 if(value==null||value===false)return ''
 if(key==='class:list'){key='class';value=Object.keys(value).filter(k=>value[k]).join(' ')}
 if(key==='style')value=Object.entries(value).map(([k,v])=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+v).join(';')
 return new Markup(' '+key+'="'+escape(value)+'"')
}
async function generate(site){
 const analyticsScript=resources.analytics
 const {work,resume,socials}=site
 const linkedin=socials.find(x=>x.title==='LinkedIn')?.link
 /* COMPONENTS */
 const files=new Map([[resources.css,resources.styles],['clarity.js',resources.clarity]])
 const base='https://nikhiltiwari.in/'
 const urls=[]
 async function page(path,component,props={},scripts=resources.modules.shared){
  const ctx={createAstro:(_,props)=>({props,site:new URL(base),url:new URL(path,base)})}
  const result=await component(ctx,props,{})
  const pageHTML=path===''?result.html.replace('</head>',()=>resources.homeStyles+'</head>'):result.html
  const html='<!doctype html>\n'+pageHTML.replace('</body>',()=>scripts+'</body>')
  files.set(path==='404.html'?path:path+'index.html',html)
  if(path!=='404.html')urls.push(base+path)
 }
 await page('',Home,{},resources.modules.home)
 await page('404.html',Missing)
 if(resume)await page('resume/',Resume)
 for(const item of work){
  const next=work.find(x=>x.slug!==item.slug&&x.featured&&x.kind!=='Insight')
  await page('work/'+item.slug+'/',Work,{item,next},resources.modules.shared+(item.slug==='commerce'?resources.modules.commerce:''))
 }
 files.set('sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>')
 files.set('studio/content.json',JSON.stringify(site,null,2)+'\n')
 return files
}
