// Credentials never enter the draft, its backups, or the generated website.
const credentialKey='studio-device-v1'
const encoder=new TextEncoder()
const context=encoder.encode(location.origin+repository+credentialKey)
let unlocking=false
function credentialStore(operation,record){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('workspace',operation==='get'?'readonly':'readwrite')
  const store=tx.objectStore('workspace')
  const req=operation==='put'?store.put(record,credentialKey):store[operation](credentialKey)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(Error('Cannot access the saved login in this browser.'))
 })
}
async function deriveDeviceKey(password,salt){
 const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},material,
  {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function rememberToken(password){
 const salt=crypto.getRandomValues(new Uint8Array(16))
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await deriveDeviceKey(password,salt)
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},key,encoder.encode(token))
 await credentialStore('put',{salt,iv,ciphertext})
}
async function openToken(password){
 const record=await credentialStore('get')
 if(!record)fail('Saved login removed. Reload to set up this device.')
 try{
  const key=await deriveDeviceKey(password,record.salt)
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:context},key,record.ciphertext)
  return new TextDecoder().decode(bytes)
 }catch{fail('Incorrect Studio password or saved login unavailable. Try again or use your token.')}
}
function setRemember(){
 const active=!unlocking&&$('#remember').checked
 $('#create').hidden=!active
 for(const input of $('#create').querySelectorAll('input')){
  input.disabled=!active
  if(!active)input.value=''
 }
}
function showLogin(known,replace=false){
 unlocking=known&&!replace
 $('#login').reset()
 $('#message').textContent=''
 $('#setup').disabled=$('#setup').hidden=$('#instructions').hidden=unlocking
 $('#unlock').hidden=$('#password').disabled=!unlocking
 $('#recovery').hidden=!known
 $('#replace').textContent=replace?'Back to password':'Forgot password or changed token?'
 $('#enter').textContent=unlocking?'Unlock Studio →':'Open Studio →'
 $('#prompt').textContent=unlocking?'Welcome back. Enter your Studio password.':replace?
 'Enter a valid token and set a password to replace the saved login.':'Enter your fine-grained GitHub token once to set up this browser.'
 $('#notice').textContent=unlocking?'Studio locks after 30 minutes of inactivity. Your password unlocks this browser only.':
 'Only remember trusted devices. The token is encrypted in this browser using your Studio password. Without Remember, sign-in lasts for this tab only.'
 $('#remember').checked=replace
 setRemember()
 $('#enter').disabled=false
}
$('#remember').onchange=setRemember
$('#replace').onclick=()=>{if(!busy)showLogin(true,unlocking)}
$('#forget').onclick=async()=>{
 if(busy||!confirm('Remove the saved login from this browser? Your drafts will stay here. This does not revoke your GitHub token.'))return
 try{await credentialStore('delete');showLogin(false)}
 catch(e){$('#message').textContent=e.message}
}
async function initDevice(){
 try{
  if(window.top!==window.self)fail('Open Studio in its own tab.')
  db=await storage()
  showLogin(!!await credentialStore('get'))
 }catch(e){$('#message').textContent=e.message}
}
initDevice()
