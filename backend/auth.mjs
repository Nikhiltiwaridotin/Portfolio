import fs from 'node:fs'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
const file='.studio/auth.json'
let session='',until=0,attempts=0,reset=0
// Codespaces can forward the browser origin as the local upstream URL.
export function studioPost(req,origin){
 const h=req.headers
 if(h['x-studio']!=='1'||(h['sec-fetch-site']&&h['sec-fetch-site']!=='same-origin'))return false
 return h.origin===origin || (h['sec-fetch-site']==='same-origin' &&
 [undefined,'http://localhost:4310','http://127.0.0.1:4310','https://localhost:4310','https://127.0.0.1:4310'].includes(h.origin))
}
export async function authorize(req,res,origin){
 const route=req.url
 if(route==='/studio.css'||route==='/login.js')return true
 const valid=session&&Date.now()<until&&(req.headers.cookie||'').split('; ').includes('__Host-studio='+session)
 const setup=!fs.existsSync(file)
 if(req.method==='POST'&&['/login','/logout'].includes(route)){
 if(!studioPost(req,origin)){res.writeHead(403);res.end('Request blocked. Open Studio in its own tab, refresh and try again.');return false}
 if(route==='/logout'){
 if(valid)session=''
 res.setHeader('Set-Cookie','__Host-studio=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
 res.end();return false
 }
 if(Date.now()>reset){attempts=0;reset=Date.now()+60000}
 if(++attempts>6){res.writeHead(429);res.end('Try again in a minute.');return false}
 let password=''
 req.setEncoding('utf8')
 for await(const chunk of req){password+=chunk;if(password.length>256)break}
 if(password.length<14||password.length>256||setup!==(req.headers['x-setup']==='yes')){
 res.writeHead(400);res.end('Use 14–256 characters. Reload if setup is already complete.');return false
 }
 const stored=setup?{salt:randomBytes(24).toString('hex')}:JSON.parse(fs.readFileSync(file))
 const hash=await derive(password,stored.salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})
 if(setup)fs.writeFileSync(file,JSON.stringify({...stored,hash:hash.toString('hex')}),{flag:'wx',mode:0o600})
 else if(!timingSafeEqual(hash,Buffer.from(stored.hash,'hex'))){res.writeHead(401);res.end('Incorrect password.');return false}
 attempts=0;session=randomBytes(32).toString('hex');until=Date.now()+3600000
 res.setHeader('Set-Cookie','__Host-studio='+session+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600')
 res.end('OK');return false
 }
 if(valid)return true
 if(req.method==='GET'&&route==='/'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.end(`<!doctype html><html lang="en"><head><title>Portfolio Studio</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/studio.css"><script defer src="/login.js"></script></head><body><aside><strong>NT.</strong><small>Portfolio Studio</small></aside><main><section><small>Private workspace</small><h1>${setup?'Set your password':'Welcome back'}</h1><p>${setup?'Use a unique passphrase for this workspace. Do not reuse your GitHub password.':'Sign in to manage your portfolio.'}</p><form method="post"><label>Studio password<input type="password" minlength="14" maxlength="256" required autocomplete="${setup?'new':'current'}-password"></label>${setup?'<label>Confirm password<input type="password" required autocomplete="new-password"></label>':''}<button disabled>Loading…</button><p role="alert">If this stays here, reload the page to load the sign-in script.</p></form></section></main></body></html>`)
 }else{res.writeHead(401);res.end('Session expired. Reload to sign in.')}
 return false
}