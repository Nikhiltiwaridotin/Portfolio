// Upgrade both the public snapshot and existing private drafts without replacing user edits.
export function upgrade(data){
 for(const x of data.experience){
  const solar=x.title==='RBSC Solar'
  if(solar&&x.caseSlug==='rbscsolar.in')x.caseSlug='rbsc-solar'
  if(solar&&(x.role===undefined||x.role==='Internship'))x.role='Business Process Improvement Intern'
  if(solar&&x.period==='07 May to 07 July')x.period='May 2026 – Jul 2026'
  x.role??=''
  x.period??=''
 }
 for(const x of data.work){
  if(!('customKind' in x)&&x.slug==='rbsc-solar'&&x.kind==='Case study')x.kind='Internship project'
  x.customKind??=''
 }
 for(const x of data.capabilities){
  x.more??=''
 }
 return data
}
export const formatOf=x=>x.kind==='Custom'?x.customKind:x.kind
