import fs from 'node:fs'
import {zipSync} from 'fflate'
export function archive(){
 const files={}
 for(const file of fs.globSync('**/*',{cwd:'dist'})){
 const path='dist/'+file
 if(fs.statSync(path).isFile())files[file.replaceAll('\\','/')]=fs.readFileSync(path)
 }
 return zipSync(files,{level:3})
}
export function backup(data,locate){
 const assets={}
 for(const file of JSON.stringify(data).match(/\/media\/[a-f0-9-]{36}\.(pdf|webp)/g)||[]){
 assets[file]=fs.readFileSync(locate(file)).toString('base64')
 }
 const bytes=Buffer.from(JSON.stringify({version:1,data,assets}))
 if(bytes.length>100*1024*1024)throw Error('Above 100 MB. Back up the project folder directly.')
 return bytes
}
export async function restore(bytes,upload){
 const {version,data,assets}=JSON.parse(bytes)
 if(version!==1||!Array.isArray(data?.work)||!Array.isArray(data.socials))throw Error('Invalid Studio backup')
 let json=JSON.stringify(data)
 for(const [file,value] of Object.entries(assets)){
 if(!/^\/media\/[a-f0-9-]{36}\.(pdf|webp)$/.test(file))throw Error('Unexpected asset')
 const next=await upload(Buffer.from(value,'base64'),file.endsWith('.pdf'))
 json=json.replaceAll(file,next)
 }
 return JSON.parse(json)
}