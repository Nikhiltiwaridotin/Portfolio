// Upgrade both the public snapshot and existing private drafts without replacing user edits.
export function upgrade(data){
 for(const x of data.experience){
  const solar=x.title==='RBSC Solar'
  if(solar&&x.caseSlug==='rbscsolar.in')x.caseSlug='rbsc-solar'
  x.role??=solar?'Internship':''
  x.period??=''
 }
 for(const x of data.work){
  if(!('customKind' in x)&&x.slug==='rbsc-solar'&&x.kind==='Case study')x.kind='Internship project'
  x.customKind??=''
 }
 for(const x of data.capabilities){
  if(x.more===undefined)x.more=x.title==='Business analysis'?'I trace a request across teams, identify where ownership becomes unclear and document what the next person needs to know.':x.title==='Data analysis'?'I check what each row represents, compare equivalent periods and reconcile a summary with its source before interpreting a change.':''
 }
 return data
}
export const formatOf=x=>x.kind==='Custom'?x.customKind:x.kind
