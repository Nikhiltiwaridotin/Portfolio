import {work,site} from '../work'
export function GET(){
const paths=['',...(site.resume?['resume/']:[]),...work.map(x=>'work/'+x.slug+'/')]
return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>https://nikhiltiwari.in/'+p+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}})
}
