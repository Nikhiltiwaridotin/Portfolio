import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export function publish(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'nt-publish-'))
 const env={...process.env,GIT_INDEX_FILE:path.join(temp,'index'),GIT_TERMINAL_PROMPT:'0',
 GIT_AUTHOR_NAME:'Nikhil Tiwari',GIT_COMMITTER_NAME:'Nikhil Tiwari',GIT_AUTHOR_EMAIL:'122506536+Nikhiltiwaridotin@users.noreply.github.com',GIT_COMMITTER_EMAIL:'122506536+Nikhiltiwaridotin@users.noreply.github.com'}
 const git=(...args)=>execFileSync('git',args,{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}).trim()
 try{
 if(git('branch','--show-current')!=='studio'||!/^https:\/\/github.com\/Nikhiltiwaridotin\/Portfolio(?:\.git)?$/i.test(git('remote','get-url','origin')))throw Error()
 git('fetch','origin','refs/heads/studio:refs/remotes/origin/studio','refs/heads/main:refs/remotes/origin/main')
 const base=git('rev-parse','HEAD'),main=git('rev-parse','origin/main')
 if(base!==git('rev-parse','origin/studio'))throw Error('outdated')
 if(git('ls-tree','--name-only',main,'studio/editor.js'))throw Error('browser-studio')
 git('read-tree',base)
 git('add','--','frontend/src/content.json','frontend/public/media')
 const src=git('commit-tree',git('write-tree'),'-p',base,'-m','Update published portfolio content')
 git('read-tree',main)
 const files=git('ls-files','-z').split('\0').filter(f=>/^(?:assets\/|work\/|resume\/|media\/|portfolio-studio-of-mine\/|(?:index.html|404.html|sitemap.xml|robots.txt|share.png|clarity.js|contact.js)$)/.test(f))
 for(const f of files)git('update-index','--force-remove','--',f)
 // Keep GitHub Pages domain settings and other files outside the generated site.
 git('--work-tree='+path.resolve('dist'),'add','--ignore-removal','-f','--','.',':(exclude)CNAME',':(exclude).github/**')
 const site=git('commit-tree',git('write-tree'),'-p',main,'-m','Publish portfolio from Studio')
 git('push','--atomic','origin',src+':refs/heads/studio',site+':refs/heads/main')
 git('update-ref','refs/heads/studio',src,base)
 execFileSync('git',['read-tree',src])
 return site
 }catch(e){console.error('Git operation failed',e.status);throw Error(e.message==='browser-studio'?'Use nikhiltiwari.in/studio/ to publish. Export a backup here to transfer existing drafts.':e.message==='outdated'?'Studio changed elsewhere. Back up and open the latest studio branch.':'Check GitHub permissions, connection and branch status before retrying.')}
 finally{fs.rmSync(temp,{recursive:true,force:true})}
}
