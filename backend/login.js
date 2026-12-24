document.querySelector('form').onsubmit=async event=>{
 event.preventDefault()
 const [p,q]=document.querySelectorAll('input'),msg=document.querySelector('[role=alert]')
 if(q&&p.value!==q.value){msg.textContent='Passwords do not match.';return}
 try{
 const r=await fetch('/login',{method:'POST',headers:{'X-Studio':'1','X-Setup':q?'yes':'no'},body:p.value})
 if(r.ok)location.replace('/')
 else msg.textContent=await r.text()
 }catch{msg.textContent='Reconnect the workspace and try again.'}
}