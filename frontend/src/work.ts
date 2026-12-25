import original from './content.json'
import {upgrade} from './upgrade.mjs'
const site=upgrade(original)
export {site}
export const {work}=site
export const socials=site.socials.filter(x=>x.enabled)
export const linkedin=socials.find(x=>x.title==='LinkedIn')?.link
export const resume=site.resume
