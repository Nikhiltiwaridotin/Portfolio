const themeButton=document.querySelector<HTMLButtonElement>('#theme')!
const root=document.documentElement
function refreshTheme(){
 const dark=root.dataset.theme==='dark'
 themeButton.setAttribute('aria-pressed',String(dark))
 themeButton.title=dark?'Switch to light mode':'Switch to dark mode'
}
themeButton.onclick=()=>{
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 try{localStorage.setItem('nt-theme',root.dataset.theme)}catch{}
 refreshTheme()
 document.dispatchEvent(new Event('themechange'))
}
refreshTheme()

const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const pointer = matchMedia('(hover: hover) and (pointer: fine)')
const enabled = document.querySelector('.ecosystem')?.getAttribute('data-motion') !== 'Off'

// Keep the pointer and hit area native. Move only the button icon.
document.querySelectorAll<HTMLElement>('.intro .actions a').forEach(link => {
  const icon = link.querySelector('svg')
  if (!icon) return
  const reset = () => icon.style.removeProperty('translate')
  link.addEventListener('pointermove', event => {
    if (!enabled || !motion.matches || !pointer.matches || event.pointerType !== 'mouse') return
    const rect = link.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - .5
    const y = (event.clientY - rect.top) / rect.height - .5
    icon.style.translate = x * 7 + 'px ' + y * 6 + 'px'
  })
  link.addEventListener('pointerleave', reset)
  link.addEventListener('pointercancel', reset)
  motion.addEventListener('change', reset)
})

if (enabled && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      if (motion.matches && !entry.target.matches(':focus-within')) {
        entry.target.animate([{opacity:.55, transform:'translateY(16px)'}, {opacity:1,transform:'none'}],
          {duration:520, easing:'cubic-bezier(.22,1,.36,1)'})
      }
    }
  }, {threshold:.04})
  document.querySelectorAll('section > h2, .project, .entry, .ventureName, .portraitFrame, .bio, .capability, .tools').forEach(item => {
    if (item.getBoundingClientRect().top >= innerHeight) observer.observe(item)
  })
}
