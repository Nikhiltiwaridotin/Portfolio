(() => {
  const id = document.currentScript.dataset.gaId
  if (!/^G-[A-Z0-9]{10}$/.test(id) || location.origin !== 'https://nikhiltiwari.in' || window.self !== window.top) return

  const key = 'nt-analytics-' + id
  let choice
  try { choice = localStorage.getItem(key) } catch {}

  function start() {
    if (window['ga-disable-' + id] === false) return
    window['ga-disable-' + id] = false
    window.dataLayer = window.dataLayer || []
    function gtag() { window.dataLayer.push(arguments) }
    window.gtag = gtag
    gtag('js', new Date())
    gtag('config', id, {allow_google_signals:false, allow_ad_personalization_signals:false})
    const tag = document.createElement('script')
    tag.async = true
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
    document.head.append(tag)
  }
  if (choice === 'allow') start()

  document.addEventListener('DOMContentLoaded', () => {
    const manage = document.createElement('button')
    manage.textContent = 'Analytics preferences'
    manage.style.cssText = 'display:block;margin:8px auto 0;font-size:13px;color:inherit'
    document.querySelector('footer .credit').append(manage)
    const panel = document.createElement('aside')
    panel.setAttribute('aria-label', 'Analytics preferences')
    panel.style.cssText = 'position:fixed;z-index:5;bottom:16px;left:4%;width:min(92%,410px);padding:20px;color:var(--ink);background:var(--paper);border:var(--line);border-radius:12px;box-shadow:0 8px 28px #0003;font-size:15px'
    panel.textContent = 'May I use Google Analytics cookies to see how visitors use this portfolio? You can change your choice in the footer.'
    panel.append(document.createElement('br'))
    panel.hidden = choice === 'allow' || choice === 'decline'
    document.body.append(panel)
    for (const option of ['Allow','Decline']) {
      const button = document.createElement('button')
      button.textContent = option
      button.style.cssText = 'display:inline-block;padding:12px 16px;margin:12px 10px 0 0;color:var(--ink);border:1px solid currentColor;border-radius:6px'
      button.onclick = () => {
        choice = option.toLowerCase()
        try { localStorage.setItem(key, choice) } catch {}
        panel.hidden = true
        if (choice === 'allow') start()
        else window['ga-disable-' + id] = true
      }
      panel.append(button)
    }
    manage.onclick = () => {
      panel.hidden = false
      panel.querySelector('button').focus()
    }
  })
})()
