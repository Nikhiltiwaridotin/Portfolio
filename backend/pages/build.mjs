import fs from 'node:fs'
import {build} from 'esbuild'
import {transform} from '@astrojs/compiler'
import {prepareData} from '../content.mjs'
import {upgrade} from '../../frontend/src/upgrade.mjs'

const read=p=>fs.readFileSync(p,'utf8')
const dest='dist/studio'
fs.mkdirSync(dest,{recursive:true})
const html=read('dist/index.html')
const css=html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]
const scope=html.match(/<section id="skills" (data-astro-cid-\w+)/)[1]
const scripts=p=>Array.from(read('dist/'+p+'index.html').matchAll(/<script type="module">[\s\S]*?<\/script>/g),m=>m[0])
// Astro may inline component styles separately from the shared stylesheet.
const homeStyles=Array.from(html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g),m=>m[0]).join('')
if(!homeStyles.includes('.skillGrid')&&!read('dist/'+css).includes('.skillGrid'))throw Error('Missing Skills styles')
const home=scripts('')
const modules={home:home.join(''),shared:home.at(-1),commerce:''}
const components={Layout:'Layout',Review:'Review',Clarity:'Clarity',Skills:'Skills',Project:'Project',Example:'Example',Home:'pages/index',Work:'pages/work/[slug]',Resume:'pages/resume',Missing:'pages/404'}
let templates=''
for(const [name,file] of Object.entries(components)){
 const src=read('frontend/src/'+file+'.astro')
 if(name==='Example'){
  const {transform:compile}=await import('esbuild')
  modules.commerce='<script type="module">'+(await compile(src.match(/<script>([\s\S]+?)<\/script>/)[1],{loader:'ts',minify:true})).code+'</script>'
 }
 const {code}=await transform(src,{filename:file+'.astro',scopedStyleStrategy:'attribute'})
 // Build only the compiled component function. No runtime eval or remote templates.
 const part=code.slice(code.search(/const \$\$\w+ = \$\$createComponent\(/),code.lastIndexOf('export default'))
 if(!part)throw Error('Unsupported component '+name)
 const id=part.match(/^const (\$\$\w+)/)[1]
 templates+=part.replace(/data-astro-cid-\w+/g,scope)+'\nconst '+name+'='+id+'\n'
}
const entry=['backend/pages/render.js','backend/frames.js','backend/panels.js','backend/studio.js','backend/pages/client.js','backend/pages/device.js'].map(read).join('\n')
const still=read('frontend/public/clarity.js').split('btn.onclick=')[0]+'sync();})()'
const params={css,homeStyles,analytics:read('frontend/src/analytics.js'),styles:read('dist/'+css),clarity:read('frontend/public/clarity.js'),modules}
await build({stdin:{contents:'const resources='+JSON.stringify(params)+';\n'+entry.replace('/* COMPONENTS */',()=>templates).replace('/* STILL */',()=>still),loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'browser',format:'iife',target:'es2022',minify:true,legalComments:'inline',outfile:dest+'/editor.js'})
fs.copyFileSync('backend/pages/index.html',dest+'/index.html')
fs.writeFileSync(dest+'/editor.css',read('backend/studio.css')+'\n'+read('backend/pages/login.css'))
const {site}=prepareData(upgrade(JSON.parse(read('frontend/src/content.json'))))
fs.writeFileSync(dest+'/content.json',JSON.stringify(site,null,2)+'\n')
