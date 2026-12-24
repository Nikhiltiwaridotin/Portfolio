const form=document.querySelector('form')
const button=form.querySelector('button')
const msg=form.querySelector('[role=alert]')
const [p,q]=form.querySelectorAll('input')
function ready(){button.disabled=false;button.textContent='Continue →'}
form.onsubmit=async event=>{
 event.preventDefault()
 if(button.disabled)return
 if(q&&p.value!==q.value){msg.textContent='Passwords do not match.';return}
 button.disabled=true
 button.textContent='Checking…'
 msg.textContent=''
 try{
 const r=await fetch('/login',{method:'POST',headers:{'X-Studio':'1','X-Setup':q?'yes':'no'},body:p.value,signal:AbortSignal.timeout(15000)})
 if(!r.ok){
 const reason=await r.text()
 msg.textContent=reason && reason.length<200 && !reason.startsWith('{') ? reason : 'Studio could not sign you in (HTTP '+r.status+'). Refresh and try again.'
 }else if((await r.text())==='OK'){
 const check=await fetch('/studio.js',{cache:'no-store'})
 if(check.ok && check.headers.get('content-type')?.includes('javascript')){location.replace('/');return}
 msg.textContent='Your password was accepted, but the session did not open. Allow cookies for this site and reload.'
 }else msg.textContent='Reopen the private Studio link from Codespaces.'
 }catch{msg.textContent='Connection interrupted. Reload Studio and try again.'}
 ready()
}
msg.textContent=''
ready()
