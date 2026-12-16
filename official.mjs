export function latest(html,today){
 const docs=[]
 for(const m of html.matchAll(/(?:href|data-url)\s*=\s*["']([^"']+\.pdf)["']/gi)){
  try{
   const url=new URL(m[1],'https://www.gymnastics.sport/site/rules/index.php')
   if(!['https://www.gymnastics.sport','https://www.worldgymnastics.sport'].includes(url.origin)||url.username||url.password)continue
   const name=decodeURIComponent(url.pathname.split('/').pop()).replace(/_/g,' ')
   const match=name.match(/^en[ -].*?RG Code of Points (20\d\d)[–-](20\d\d)/i)
   if(!match||/until|mark.up|brochure|historical|draft|forms/i.test(name))continue
   const date=name.match(/valid from (\d+)(?:st|nd|rd|th)? (\w+) (20\d\d)/i)
   const from=date?Date.parse(date[1]+' '+date[2]+' '+date[3]+' GMT'):Date.UTC(+match[1],0)
   if(!Number.isFinite(from)||from>today||today.getUTCFullYear()>+match[2])continue
   docs.push({url:url.href,from,changed:!name.includes('2025-2028 - valid from 1st April 2025.pdf'),date:today.toISOString().slice(0,10)})
  }catch{}
 }
 return docs.sort((a,b)=>b.from-a.from)[0]
}
