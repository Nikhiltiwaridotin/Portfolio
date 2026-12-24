import {authorize,studioPost} from './auth.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {Readable} from 'node:stream'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-test-'))
const prev=process.cwd()
process.chdir(dir)
fs.mkdirSync('.studio')
const origin='https://example.test',pw=randomUUID()
async function call(url,body='',setup=false,cookie=''){
 const req=Readable.from([Buffer.from(body)])
 Object.assign(req,{method:body?'POST':'GET',url,headers:{origin,cookie,'x-studio':'1','x-setup':setup?'yes':'no'}})
 const res={code:200,setHeader(k,v){this[k]=v},writeHead(n){this.code=n},end(s){this.body=s}}
 res.ok=await authorize(req,res,origin)
 return res
}
try{
 const headers={'sec-fetch-site':'same-origin','x-studio':'1',origin:'http://localhost:4310'}
 assert(studioPost({headers},origin))
 assert(!studioPost({headers:{...headers,origin:'https://other.test'}},origin))
 assert(!studioPost({headers:{...headers,'sec-fetch-site':'cross-site'}},origin))
 assert(!studioPost({headers:{...headers,'x-studio':''}},origin))
 assert.equal((await call('/media/test')).code,401)
 assert.match((await call('/')).body,/Set your password/)
 const login=await call('/login',pw,true)
 const cookie=login['Set-Cookie'].split(';')[0]
 assert((await call('/','',false,cookie)).ok)
 assert(!(await call('/','',false,'bad')).ok)
 assert.equal((await call('/login',randomUUID())).code,401)
 assert.equal((await call('/login',pw,true)).code,400)
 await call('/logout','logout',false,cookie)
 assert(!(await call('/','',false,cookie)).ok)
 assert.equal((await call('/login',pw)).code,200)
 assert(!fs.readFileSync('.studio/auth.json','utf8').includes(pw))
 console.log('Setup, session, denial, logout, and password checks passed')
}finally{process.chdir(prev);fs.rmSync(dir,{recursive:true,force:true})}
