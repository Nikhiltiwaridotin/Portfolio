import {z} from 'zod'
const error=message=>{throw Error(message)}
const text=z.string().trim().min(1).max(30000)
const link=z.string().url().startsWith('https://')
const optional=link.or(z.literal(''))
const pdf=z.string().regex(/^(\/media\/[a-f0-9-]{36}\.pdf)?$/)
const image=z.string().regex(/^(\/media\/[a-f0-9-]{36}\.(webp|png))?$/)
const block=z.object({title:text,text})
const schema=z.object({
 name:text,initials:text,focus:text,headline:text,accent:text,intro:text,photo:image,resume:pdf,
 motion:z.enum(['Standard','Gentle','Off']),photoX:z.number().min(0).max(100),photoPosition:z.number().min(0).max(100),photoZoom:z.number().min(100).max(200),
 logo:image,share:image,location:z.string(),socials:z.object({title:text,link,enabled:z.boolean()}).array(),educationList:block.array(),email:z.string().email().or(z.literal('')),contact:text,
 seoTitle:text,description:text,about:text,
 ga4:z.string().trim().regex(/^(G-[A-Z0-9]{10})?$/,'Google tools — use a GA4 Measurement ID such as G-XXXXXXXXXX.').optional(),
 googleVerification:z.string().trim().regex(/^(?:(?!github_pat_|gh[pousr]_|AIza)[A-Za-z0-9_-]{20,128})?$/,'Google tools — use the Search Console HTML tag, not a DNS record.').optional(),
 experience:block.extend({role:z.string(),period:z.string(),link:optional,venture:z.boolean().default(false),caseSlug:z.string().default("")}).array(),capabilities:block.extend({more:z.string()}).array(),skills:z.object({title:text,level:z.string().default("")}).array(),
 work:z.object({slug:z.string().max(90).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/,'Use lowercase words separated by hyphens'),
 title:text,featured:z.boolean().default(true),date:z.string().default(''),tools:z.string().default(''),links:z.object({title:text,link}).array().default([]),customKind:z.string().trim().max(60),kind:z.enum(['Case study','Project','Insight','Internship project','Custom']),type:text,intro:text,body:block.array(),link:optional,pdf,image,alt:z.string().trim(),draft:z.literal(false)}).array()
})
export function prepareData(data){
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
 used.delete('')
 return {site,used}
}
