import {upgrade} from '../frontend/src/upgrade.mjs'
import {authorize,studioPost} from './auth.mjs'
import {publish} from './publish.mjs'
import {archive,backup,restore} from './archive.mjs'
import {fileURLToPath} from 'node:url'
import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {z} from 'zod'

const root='frontend/src/content.json', store='.studio', media='frontend/public/media'
const draft=store+'/draft.json'
for(const dir of [store,media]) fs.mkdirSync(dir,{recursive:true})
const filename=/^[a-f0-9-]{36}\.(pdf|webp)$/
const filePath=p=>fs.existsSync(store+p)?store+p:'frontend/public'+p
fs.mkdirSync(store+'/media',{recursive:true})
const error=message=>{throw new Error(message)}
const write=(path,data)=>{
 const temp=path+'.tmp'
 fs.writeFileSync(temp,JSON.stringify(data,null,2)+'\n')
 fs.renameSync(temp,path)
}
const text=z.string().trim().min(1).max(30000)
const link=z.string().url().startsWith('https://')
const optional=link.or(z.literal(''))
const pdf=z.string().regex(/^(\/media\/[a-f0-9-]{36}\.pdf)?$/)
const image=z.string().regex(/^(\/media\/[a-f0-9-]{36}\.webp)?$/)
const block=z.object({title:text,text})
const schema=z.object({
 name:text,initials:text,focus:text,headline:text,accent:text,intro:text,photo:image,resume:pdf,
 motion:z.enum(['Standard','Gentle','Off']),photoX:z.number().min(0).max(100),photoPosition:z.number().min(0).max(100),photoZoom:z.number().min(100).max(200),
 logo:image,share:image,location:z.string(),socials:z.object({title:text,link,enabled:z.boolean()}).array(),educationList:block.array(),email:z.string().email().or(z.literal('')),contact:text,
 seoTitle:text,description:text,about:text,
 experience:block.extend({role:z.string(),period:z.string(),link:optional,venture:z.boolean().default(false),caseSlug:z.string().default("")}).array(),capabilities:block.extend({more:z.string()}).array(),skills:z.object({title:text,level:text}).array(),
 work:z.object({slug:z.string().max(90).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/,'Use lowercase words separated by hyphens'),
 title:text,featured:z.boolean().default(true),date:z.string().default(''),tools:z.string().default(''),links:z.object({title:text,link}).array().default([]),customKind:z.string().trim().max(60),kind:z.enum(['Case study','Project','Insight','Internship project','Custom']),type:text,intro:text,body:block.array(),link:optional,pdf,image,alt:z.string().trim(),draft:z.literal(false)}).array()
})
function prepare(data){
 const check=schema.safeParse({ ...data,socials:data.socials.filter(x=>x.enabled),work:data.work.filter(x=>x.draft===false&&!x.archived).map(x=>({...x,body:x.body.filter(b=>b.text.trim())}))})
 if(!check.success){
 const i=check.error.issues[0]
 error(i.path.join(' → ')+' — '+i.message)
 }
 const site=check.data
  if(!site.experience.some(x=>x.venture))site.logo=''
 const used=new Set([site.resume,site.photo,site.logo,site.share])
 const slugs=new Set()
 for(const item of site.work){
 if(item.kind==='Custom'&&!item.customKind)error('Add a custom format for '+item.title)
 if(slugs.has(item.slug))error('Duplicate URL: '+item.slug)
 slugs.add(item.slug)
 if(item.image&&!item.alt)error('Add an image description for '+item.title)
 used.add(item.image);used.add(item.pdf)
 }
 for(const p of used)if(p){
 const target='frontend/public'+p
 if(!fs.existsSync(filePath(p)))error('Missing upload. Please attach the file again.')
 if(!fs.existsSync(store+p))fs.copyFileSync(target,store+p)
 if(!fs.existsSync(target))fs.copyFileSync(store+p,target)
 }
 const previous=fs.readFileSync(root)
 const removed=[]
 try{
 for(const f of fs.readdirSync(media))if(filename.test(f)&&!used.has('/media/'+f)){
 fs.copyFileSync(media+'/'+f,store+'/media/'+f)
 fs.unlinkSync(media+'/'+f)
 removed.push(f)
 }
 write(root,site)
 execFileSync(process.execPath,[fileURLToPath(new URL('./astro.js',import.meta.resolve('astro/package.json'))),'build'],{stdio:'inherit',env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1'}})
 }catch{
 fs.writeFileSync(root,previous)
 for(const f of removed)fs.copyFileSync(store+'/media/'+f,media+'/'+f)
 error('Build failed. Check the Studio terminal and prepare again.')
 }
}
async function upload(bytes,isPDF){
 const path='/media/'+randomUUID()+(isPDF?'.pdf':'.webp')
 if(isPDF){
 if(bytes.subarray(0,5).toString()!=='%PDF-'||!bytes.subarray(-1024).includes('%%EOF'))error('Choose a complete PDF document.')
 fs.writeFileSync(store+path,bytes)
 }else{
 const img=sharp(bytes,{limitInputPixels:40000000})
 if(!['jpeg','png','webp'].includes((await img.metadata()).format))error('Choose a JPEG, PNG or WebP image.')
 await img.rotate().resize({width:2200,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:89}).toFile(store+path)
 }
 return path
}
const space=process.env.CODESPACE_NAME
if(!space||!/^[-a-z0-9]+$/.test(space)||execFileSync('gh',['api','user','--jq','.id'],{encoding:'utf8'}).trim()!=='122506536')throw Error('Start this workspace using the portfolio owner GitHub account.')
const publicHost=space+'-4310.app.github.dev'
const origin='https://'+publicHost
const address='127.0.0.1'
let ready=false
const host=address+':4310'
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',pdf:'application/pdf',png:'image/png',woff2:'font/woff2',xml:'application/xml',txt:'text/plain'}
function sendFile(res,p){
 if(!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end('Page unavailable')}
 res.setHeader('Content-Type',types[p.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(p).pipe(res)
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 const path=req.url
 if(![host,publicHost,'localhost:4310'].includes(req.headers.host)&&req.headers['x-forwarded-host']!==publicHost){res.writeHead(403);return res.end()}
 try{
 if(!await authorize(req,res,origin))return
 if(req.method==='GET'){
 const preview=path.split('?')[0]
 if(/^\/preview\/[a-zA-Z0-9_./-]*$/.test(preview)&&!preview.includes('..')){
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'")
 return sendFile(res,'dist'+preview.slice(8)+(preview.endsWith('/')?'index.html':''))
 }
 if(path==='/')return sendFile(res,'backend/index.html')
 if(['/frames.js','/login.js','/panels.js','/studio.js','/studio.css'].includes(path))return sendFile(res,'backend'+path)
 if(path.startsWith('/media/')&&filename.test(path.slice(7)))return sendFile(res,filePath(path))
 }
 if(req.method!=='POST'||!studioPost(req,origin)){res.writeHead(403);return res.end()}
 res.setHeader('Content-Type','application/json')
 const chunks=[]
 let length=0
 for await(const bytes of req){
 length+=bytes.length
 if(length>(path==='/restore'?100:path==='/save'||path==='/prepare'?2:15)*1024*1024)error('File too large. Uploads must be under 15 MB.')
 chunks.push(bytes)
 }
 const body=Buffer.concat(chunks)
 if(path==='/publish'){
 if(!ready||body.toString()!=='Publish public files')error('Prepare the site first.')
 const sha=publish()
 ready=false
 return res.end(JSON.stringify(sha))
 }
 if(path==='/library')return res.end(JSON.stringify([...new Set([...fs.readdirSync(media),...fs.readdirSync(store+'/media')])].filter(f=>filename.test(f)).map(f=>'/media/'+f)))
 if(path==='/backup'||path==='/export'){
 const bytes=path==='/backup'?backup(JSON.parse(body),filePath):archive()
 res.setHeader('Content-Type','application/octet-stream');return res.end(bytes)
 }
 if(path==='/restore')return res.end(JSON.stringify(upgrade(await restore(body,upload))))
 if(path==='/load')return res.end(JSON.stringify(upgrade(JSON.parse(fs.readFileSync(fs.existsSync(draft)?draft:root)))))
 if(path==='/pdf'||path==='/image')return res.end(JSON.stringify(await upload(body,path==='/pdf')))
 if(path!=='/save'&&path!=='/prepare')error('Unknown request')
 const data=upgrade(JSON.parse(body))
 if(!Array.isArray(data.work))error('Invalid data')
 ready=false;write(draft,data)
 if(path==='/prepare'){prepare(data);ready=true}
 res.end('true')
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
}).listen(4310,address,()=>console.log('Private Studio '+origin))
