import portable from './backend/portable.mjs'
import {defineConfig} from 'astro/config'
export default defineConfig({integrations:[portable],build:{assets:'assets'},srcDir:'./frontend/src', publicDir:'./frontend/public', site:'https://nikhiltiwari.in', devToolbar:{enabled:false}})
