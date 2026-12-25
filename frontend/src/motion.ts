const themeButton=document.querySelector<HTMLButtonElement>('#theme')!
const root=document.documentElement
function refreshTheme(){
 const dark=root.dataset.theme==='dark'
 themeButton.setAttribute('aria-pressed',String(dark))
 themeButton.title=dark?'Switch to light mode':'Switch to dark mode'
}
function switchPalette(){
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 try{localStorage.setItem('nt-theme',root.dataset.theme)}catch{}
 refreshTheme()
 document.dispatchEvent(new Event('themechange'))
}
refreshTheme()
let fadeTimer:number
themeButton.onclick=()=>{
 if(!motion.matches){switchPalette();return}
 if(!document.startViewTransition){
  clearTimeout(fadeTimer)
  root.classList.add('theme-fade')
  switchPalette()
  fadeTimer=window.setTimeout(()=>root.classList.remove('theme-fade'),420)
  return
 }
 root.classList.add('theme-snapshot')
 const transition=document.startViewTransition(switchPalette)
 transition.finished.finally(()=>root.classList.remove('theme-snapshot'))
}

const backTop = document.querySelector<HTMLButtonElement>('.backTop')!

function clearSectionHash() {
  if (location.hash) history.replaceState(history.state, '', location.href.split('#')[0])
}

if (location.hash === '#top') clearSectionHash()

backTop.addEventListener('click', () => {
  clearSectionHash()
  document.querySelector<HTMLElement>('header .brand')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: motion.matches ? 'smooth' : 'instant' })
})

// Keep the control fixed during scroll. Match its resting position to the footer.
const footer=document.querySelector('footer')!
const download=footer.querySelector('a[download]')
const phone=matchMedia('(max-width:760px)')
function alignBackTop(){
 const box=footer.getBoundingClientRect()
 const link=download?.getBoundingClientRect()
 const center=phone.matches&&link ? box.bottom-link.top-link.height/2 : box.height+42
 backTop.style.setProperty('--return-inset',Math.min(center,innerHeight*.36)-22+'px')
}
new ResizeObserver(alignBackTop).observe(footer)
window.addEventListener('resize',alignBackTop)
alignBackTop()
function syncBackTop(){
 const atTop=window.scrollY<=0
 if(backTop.hidden!==atTop)backTop.hidden=atTop
}
window.addEventListener('scroll',syncBackTop,{passive:true})
window.addEventListener('pageshow',syncBackTop)
syncBackTop()

const menuButton=document.querySelector<HTMLButtonElement>('#menu-toggle')!
const navigation=document.querySelector<HTMLElement>('#primary-nav')!
const actions=menuButton.parentElement!
const compact=matchMedia('(max-width: 1050px)')
function setMenu(open:boolean){
 navigation.hidden=compact.matches&&!open
 menuButton.setAttribute('aria-expanded',String(open))
}
function arrangeMenu(){
 // Keep keyboard traversal in the same order as the visible controls.
 if(compact.matches)actions.after(navigation)
 else actions.before(navigation)
 menuButton.hidden=!compact.matches
 setMenu(false)
}
arrangeMenu()
compact.addEventListener('change',arrangeMenu)
menuButton.onclick=()=>setMenu(navigation.hidden)
document.addEventListener('click',e=>{
 if(compact.matches&&!navigation.hidden&&!menuButton.contains(e.target as Node))setMenu(false)
})
document.addEventListener('focusin',e=>{
 if(compact.matches&&!navigation.contains(e.target as Node)&&e.target!==menuButton)setMenu(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&compact.matches&&!navigation.hidden){setMenu(false);menuButton.focus()}
})
window.addEventListener('pageshow',()=>setMenu(false))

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
