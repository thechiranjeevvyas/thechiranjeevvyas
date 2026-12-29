import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import subset from 'subset-font'
import * as icons from 'simple-icons'
import cfg from './config.json' with { type:'json' }

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
mkdirSync('cards',{recursive:true})
const font = readFileSync('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2')
const range = n=>Array.from({length:n},(_,i)=>i)
const hash = s=>createHash('sha256').update(s).digest('hex').slice(0,7)
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const noise = i=>Math.sin(i*137.37+17)**2
const cache = existsSync('data/github.json') && JSON.parse(readFileSync('data/github.json'))
const sample = cache.username !== cfg.username
function example(){
  const days=range(365).map(i=>({
    date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),
    contributionCount:i>=190&&i<216 ? i%4+1 : Math.floor(noise(i*i)*5)
  }))
  return {days,total:days.reduce((s,d)=>s+d.contributionCount,0),commits:482,prs:34,issues:18,stars:76,repos:27,
    languages:{Python:38,TypeScript:24,JavaScript:17,Go:11,HTML:6,CSS:4}}
}
const data=sample?example():cache
const photo=await sharp(cfg.photo).extract(cfg.crop).resize(40,40).removeAlpha().raw().toBuffer()
const pixels=range(1600).map(i=>{
  const [r,g,b]=photo.subarray(i*3,i*3+3)
  return r>g*1.55 && r>b*1.5 && r>38 ? -1 : Math.min(6,Math.floor(7*(Math.max(0,g-5)/193)**0.58))
})
const glyphs={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
  E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
  I:'1f04040404041f',J:'1f02020202120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',
  Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f'
}
const logos=new Map(Object.values(icons).map(o=>[o.slug,o.path]))
const paths={
  linkedin:'M4 9v11M4 4v1M10 20V9m0 5q1-5 6-5t4 6v5',
  powershell:'M5 4h17l-4 16H1zM8 8l4 4-6 4m6 0h4',
  portfolio:'M2 7h20v14H2zM8 7V3h8v4M2 12h20M12 11v3',
  email:'M2 5h20v14H2zM2 5l10 8L22 5',
  pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0'
}
const themes={
  dark:['100C1C 302342 F3EAFF B5A3CC A78BFA C084FC 1B132B','21182F 3B2160 6D28D9 8B5CF6 C084FC','21152F 3B2160 5B21B6 7C3AED A78BFA C084FC E9D5FF'],
  light:['F8F5FF E2D6F5 24143D 715C8C 7C3AED 6D28D9 F0E9FA','EDE5F7 DCC7FA B794F6 8B5CF6 6D28D9','F1E8FF E4D2FC C4A5FA A78BFA 8B5CF6 6D28D9 4C1D95']
}
const images=[]
for(const [mode,palette] of Object.entries(themes)){
  const [[bg,border,ink,muted,accent,hi,tile],levels,portrait]=palette.map(s=>s.split(' ').map(c=>'#'+c))
  if(mode==='light')portrait.reverse()
  let body='',chars=''
  function box(x,y,w,h,color,r=3){
    body+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
  }
  function label(x,y,s,size=24,color=ink,anchor='start',max=1280){
    chars+=s
    body+=`<text x="${x}" y="${y}" font-size="${Math.min(size,max/(String(s).length*.605)).toFixed(1)}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`
  }
  function icon(x,y,name,size){
    const key=({'Node.js':'nodedotjs','Next.js':'nextdotjs',Bash:'gnubash','C++':'cplusplus'}[name]||name.toLowerCase().replace(/[ .]/g,''))
    const path=logos.get(key)
    body+=`<path transform="translate(${x} ${y}) scale(${size/24})" ${path?`fill="${accent}"`:`fill="none" stroke="${accent}" stroke-width="2"`} d="${path||paths[key]||'M3 4h18v16H3zM6 9l3 3-3 3m5 0h6'}"/>`
  }
  function animate(ms,draw,type='pop'){
    body+=`<g class="${type}" style="animation-delay:${Math.round(ms)-4800}ms">`
    draw()
    body+='</g>'
  }
  function heading(s){
    ;[1,2,3,4].forEach((v,i)=>animate(i*85,()=>box(36+i%2*14,30+Math.floor(i/2)*14,11,11,levels[v],2)))
    label(78,53,s,30)
  }
  async function card(id,w,h,alt,url='',stats=false){
    if(stats&&sample){
      label(w-32,51,'Sample data',19,muted,'end')
      alt='Sample data · '+alt
    }
    const encoded=(await subset(font,[...new Set(chars)].join(''),{targetFormat:'woff2'})).toString('base64')
    const css=`@font-face{font-family:JB;src:url(data:font/woff2;base64,${encoded}) format("woff2")}
text{font-family:JB,monospace;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
:where(g[class]){transform-box:fill-box;transform-origin:center;animation:pop 12s ease-out infinite both}
.drop{animation-name:drop}.flip{animation-name:flip}.line{animation-name:line;transform-origin:top}
.lit{animation-name:lit}.trace{animation-name:trace}
}
@keyframes pop{0%,96%,100%{opacity:0;transform:scale(.35)}3%,91%{opacity:1;transform:none}}
@keyframes drop{0%,96%,100%{opacity:0;transform:translateY(-34px)}4%,91%{opacity:1;transform:none}}
@keyframes flip{0%,96%,100%{opacity:0;transform:scaleX(0)}5%,91%{opacity:1;transform:none}}
@keyframes line{0%,96%,100%{transform:scaleY(0)}4%,91%{transform:scaleY(1)}}
@keyframes lit{0%,94%,100%{opacity:0;transform:scale(.3)}3%,89%{opacity:1;transform:none}6%,14%{filter:none}10%{filter:brightness(1.35) drop-shadow(0 0 4px ${hi})}}
@keyframes trace{0%,94%,100%{opacity:0}2%,89%{opacity:1}3%{filter:drop-shadow(0 0 3px ${hi})}7%{filter:none}}`
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${esc(alt)}</title><style>${css}</style>
<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="18" fill="${bg}" stroke="${border}" stroke-width="2"/>
${body}</svg>`
    writeFileSync(`cards/${id}-${mode}.svg`,svg)
    if(mode==='dark')images.push({id,alt,url,width:w===1280?100:w===630?49:23})
    chars=body=''
  }

  pixels.forEach((v,i)=>{
    const x=i%40,y=Math.floor(i/40)
    animate((x+y)*12,()=>box(32+x*9,31+y*9,7.7,7.7,v<0?levels[0]:portrait[v],1.5))
  })
  const name=cfg.name.toUpperCase()
  const step=Math.min(23,Math.floor(810/(name.length*6-1)))
  const cols=Math.floor(810/step)
  for(let x=0;x<cols;x++)for(let y=0;y<11;y++){
    const left=432+x*step,top=146+(y-5.5)*step
    const row=glyphs[name[Math.floor(x/6)]]?.slice((y-2)*2,(y-1)*2)
    const on=y>=2&&y<=8&&x%6<5&&(parseInt(row,16)&(16>>(x%6)))
    const square=color=>box(left,top,step-2,step-2,color,2)
    const seed=noise(x*x+37*y*y+13*x*y)
    animate(seed*310,()=>square(levels[seed>.82?1:0]))
    if(on)animate(410+1100*x/cols,()=>square(y<5?accent:hi),'lit')
  }
  animate(650,()=>label(432,302,cfg.role,31,ink,'start',806))
  animate(850,()=>{icon(432,335,'pin',27);label(473,358,cfg.location,25,muted)})
  await card('header',1280,420,[cfg.name,cfg.role,cfg.location].join(' · '))

  heading('git log --graph')
  cfg.about.forEach(([message,date],i)=>{
    const y=111+i*54
    if(i)animate(i*270-195,()=>box(46,y-61,4,54,accent,0),'line')
    animate(i*270,()=>{
      box(39,y-16,18,18,i?accent:hi)
      if(i)box(44,y-11,8,8,bg,1)
      label(80,y,hash(message),23,accent)
      if(!i)label(207,y,'(HEAD -> main)',23,hi)
      label(i?207:420,y,message,24,ink,'start',i?850:641)
      label(1243,y,date,22,muted,'end')
    })
  })
  await card('about',1280,154+54*(cfg.about.length-1),cfg.about.map(a=>a.join(' · ')).join(' / '))

  heading('Tech stack')
  cfg.stack.forEach((name,i)=>animate(i*77,()=>{
    const x=36+i%8*153,y=84+Math.floor(i/8)*153
    box(x,y,137,137,tile,9)
    icon(x+43,y+25,name,51)
    label(x+68,y+111,name,21,ink,'middle',123)
  },'flip'))
  await card('stack',1280,104+153*Math.ceil(cfg.stack.length/8),cfg.stack.join(', '))

  heading('GitHub stats')
  const stats={Commits:data.commits,PRs:data.prs,Issues:data.issues,Stars:data.stars,Repos:data.repos}
  const peak=Math.log1p(Math.max(1,...Object.values(stats)))
  Object.entries(stats).forEach(([key,n],i)=>{
    const x=85+i*115,rows=Math.ceil(11*Math.log1p(n)/peak)
    for(let j=0;j<rows;j++)for(let k=0;k<4;k++){
      animate(i*95+j*79+k*20,()=>box(x-38+k*20,321-j*20,17,17,levels[2+Math.floor(3*j/rows)]),'drop')
    }
    animate(i*95+rows*79,()=>label(x,326-rows*20,n.toLocaleString('en-US'),26,ink,'middle',105))
    label(x,378,key,21,muted,'middle')
  })
  await card('stats',630,412,Object.entries(stats).map(a=>a.join(' ')).join(', '),'',true)

  heading('Languages')
  const langs=Object.entries(data.languages).filter(([k,v])=>k!=='Other'&&v>0).sort((a,b)=>b[1]-a[1])
  const top=langs.slice(0,5)
  const rest=langs.slice(5).reduce((s,a)=>s+a[1],data.languages.Other||0)
  if(rest)top.push([langs.length===6&&!data.languages.Other?langs[5][0]:'Other',rest])
  const sum=top.reduce((s,a)=>s+a[1],0)
  let count=0,bytes=0
  const legend=[]
  const colors=mode==='dark'?['#E9D5FF',hi,levels[3],levels[2],'#56308A',levels[1]]:['#4C1D95',hi,levels[3],'#A78BFA','#C4A5FA',levels[1]]
  top.forEach(([name,value],i)=>{
    bytes+=value
    const end=Math.round(bytes/sum*100),pct=end-count
    const y=120+i*47
    box(322,y-17,17,17,colors[i])
    label(354,y,name,21,ink,'start',181)
    label(599,y,pct?pct+'%':'<1%',21,muted,'end')
    legend.push(name+' '+(pct?pct+'%':'<1%'))
    for(let j=count;j<end;j++)animate(j*13,()=>box(36+j%10*26,88+Math.floor(j/10)*26,22,22,colors[i]))
    count=end
  })
  if(!top.length)label(36,220,'No public language data',23,muted)
  await card('languages',630,412,legend.join(', ')||'No public language data','',true)

  heading('Contribution streak')
  const days=data.days
  const offset=new Date(days[0].date).getUTCDay()
  const pitch=Math.min(17,Math.floor(908/Math.ceil((days.length+offset)/7)))
  let run=0,longest=0,last=-1,current=0
  days.forEach((day,i)=>{
    run=day.contributionCount?run+1:0
    if(run>longest){longest=run;last=i}
    if(day.contributionCount||i<days.length-1)current=run
  })
  const fmt=i=>new Date(days[i].date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  let previous=-90
  days.forEach(({date,contributionCount,contributionLevel},i)=>{
    const x=36+Math.floor((offset+i)/7)*pitch,y=124+(offset+i)%7*pitch
    if(date.endsWith('-01')&&x-previous>53&&x<894){
      label(x,105,fmt(i).split(' ')[0],18,muted)
      previous=x
    }
    const v=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(contributionLevel)
    animate(i*2.3,()=>box(x,y,pitch-3,pitch-3,levels[v<0?contributionCount:v]))
    if(i<=last&&i>last-longest)animate(950+(i-last+longest)*Math.min(65,1900/longest),()=>box(x,y,pitch-3,pitch-3,mode==='dark'?'#E9D5FF':'#4C1D95'),'trace')
  })
  label(36,287,'Less',19,muted)
  levels.forEach((c,i)=>box(98+21*i,272,16,16,c))
  label(212,287,'More',19,muted)
  const final=days.length-1,active=final-Number(!days[final].contributionCount)
  const dates=(end,n)=>n?fmt(end-n+1)+' – '+fmt(end):'No streak'
  const metrics=[
    [data.total,'contributions',days[0].date+' – '+days[final].date],
    [current,'current streak',dates(active,current)],
    [longest,'longest streak',dates(last,longest)]
  ]
  metrics.forEach(([n,key,date],i)=>animate(450+i*170,()=>{
    label(966,104+i*75,n,29,accent)
    label(1244,104+i*75,key,20,ink,'end')
    label(966,132+i*75,date,19,muted)
  }))
  await card('streak',1280,325,metrics.map(a=>a.join(' ')).join(', '),'',true)

  heading('Projects')
  await card('projects',1280,84,'Projects')
  for(const [i,p] of cfg.projects.entries()){
    animate(100,()=>label(34,57,p.name,31,accent,'start',555))
    const lines=['']
    for(const word of p.description.split(' ')){
      if(lines.at(-1).length+word.length>39)lines.push('')
      lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
    }
    const height=Math.max(224,158+lines.length*33)
    lines.forEach((line,j)=>animate(220+j*130,()=>label(34,104+j*33,line,23,ink,'start',560)))
    animate(580,()=>{
      const color=({Python:'#4385BE',HTML:'#E34C26','Jupyter Notebook':'#DA5B0B'})[p.language]||hi
      body+=`<circle cx="43" cy="${height-44}" r="8" fill="${color}"/>`
      label(63,height-37,p.language,20,muted)
      label(595,height-37,p.tags.map(t=>'#'+t).join('  '),20,accent,'end',520-p.language.length*12)
    })
    await card('project-'+(i+1),630,height,p.name+' · '+p.description+' '+p.language,p.url)
  }
  for(const [i,[name,url]] of Object.entries(cfg.links).filter(a=>a[1]).slice(0,4).entries()){
    animate(0,()=>icon(148-name.length*7-27,29,name,34),'flip')
    animate(195,()=>label(148-name.length*7+23,54,name,24))
    await card('link-'+(i+1),296,92,name,name==='Email'&&!url.startsWith('mailto:')?'mailto:'+url:url)
  }
  label(36,62,'git push origin main',24)
  range(32).forEach(i=>animate(i*47,()=>box(365+i*17,45,14,17,levels[2+Math.floor(i/11)])))
  animate(1700,()=>label(1244,62,'Everything up-to-date',23,accent,'end'))
  await card('footer',1280,106,'git push origin main · Everything up-to-date')
}
const rows=[]
for(const {id,width,alt,url} of images){
  const src='profile/cards/'+id
  const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img width="${width}%" src="${src}-light.svg" alt="${esc(alt)}"></picture>`
  if(rows.at(-1)?.used+width>100||!rows.length)rows.push({used:0,items:[]})
  rows.at(-1).used+=width
  rows.at(-1).items.push(url?`<a href="${esc(url)}">${pic}</a>`:pic)
}
writeFileSync('../README.md',rows.map(row=>'<p align="center">\n'+row.items.join('\n')+'\n</p>\n').join('\n'))


