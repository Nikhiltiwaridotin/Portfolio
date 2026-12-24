import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// Keep a single export usable on a repository path or a custom domain.
export default {name:'portable-links',hooks:{
 'astro:build:done'({dir}){
 const root=fileURLToPath(dir)
 fs.rmSync(path.join(root,'contact.js'),{force:true})
 fs.rmSync(path.join(root,'architecture.webp'),{force:true})
 const site=JSON.parse(fs.readFileSync('frontend/src/content.json','utf8'))
 fs.rmSync(path.join(root,'Nikhil-Tiwari.pdf'),{force:true})
 if(site.share)fs.rmSync(path.join(root,'share.png'),{force:true})
 if(!site.resume)fs.rmSync(path.join(root,'resume/index.html'),{force:true})
 for(const relative of fs.globSync('**/*.{html,css}',{cwd:root})){
 const filename=path.join(root,relative)
 const prefix=path.relative(path.dirname(filename),root).replaceAll('\\','/')||'.'
 const source=fs.readFileSync(filename,'utf8')
 const result=relative.endsWith('.html')
 ?source.replace(/(\s(?:src|href|data)=")\/(?!\/)/g,'$1'+prefix+'/')
 :source.replace(/url\((["']?)\/assets\//g,'url($1./')
 fs.writeFileSync(filename,result)
 }
 }
}}
