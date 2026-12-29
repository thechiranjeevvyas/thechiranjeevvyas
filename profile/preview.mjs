import {createServer} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
createServer((req,res)=>{
  const path=req.url.slice(1)
  if(/^profile\/cards\/[a-z0-9-]+\.svg$/.test(path)&&existsSync(path)){
    res.setHeader('Content-Type','image/svg+xml')
    return res.end(readFileSync(path))
  }
  if(path!==''&&path!=='light'){
    res.writeHead(404)
    return res.end()
  }
  const light=path==='light'
  const cards=readFileSync('README.md','utf8').replace(/<source [^>]*>/g,'')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>GitHub profile preview</title>
  <style>body{background:${light?'#fff':'#0d1117'};margin:16px auto;max-width:830px;padding:0 12px;font:14px system-ui}
  nav{text-align:right}a{color:${light?'#6d28d9':'#c4a5fa'}}img{vertical-align:middle}
  p{margin:12px 0;font-size:min(1.5vw,16px)}p:has(img[width="23%"]){display:flex;justify-content:space-between}
  p:has(img[width="23%"]) a{width:23%}img[width="23%"]{width:100%}</style>
  <nav><a href="/">Dark</a> &nbsp; <a href="/light">Light</a></nav>
  ${light?cards:cards.replaceAll('-light.svg','-dark.svg')}</html>`)
}).listen(4379,'127.0.0.1',()=>console.log('http://127.0.0.1:4379/'))


