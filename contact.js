document.querySelector('form[data-address]')?.addEventListener('submit',event=>{
 event.preventDefault()
 const form=event.currentTarget
 const data=new FormData(form)
 const body=data.get('message')+'\n\n'+data.get('name')+'\n'+data.get('email')
 form.querySelector('[role=status]').textContent='Send from your email app. If it did not open, use the address above.'
 location.href='mailto:'+form.dataset.address+'?subject=Portfolio%20enquiry&body='+encodeURIComponent(body)
})
