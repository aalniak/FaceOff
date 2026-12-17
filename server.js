import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {portraits} from './portraits.js'

const rooms = new Map()
const files = new Map()
function asset(url,path,type){files.set(url,[type,readFileSync(new URL(path,import.meta.url))])}
asset('/','index.html','text/html; charset=utf-8')
asset('/app.js','app.js','text/javascript; charset=utf-8')
asset('/style.css','style.css','text/css')
asset('/body.woff2','node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2','font/woff2')
asset('/title.woff2','node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2','font/woff2')
for(const name of 'circle-help volume-2 volume-x link-2 users-round messages-square send-horizontal lock-keyhole x check arrow-right copy scan-face grid-2x2 crosshair rotate-ccw'.split(' ')){
  asset('/'+name+'.svg','node_modules/lucide-static/icons/'+name+'.svg','image/svg+xml')
}
portraits.forEach((svg,i)=>files.set('/face/'+i,['image/svg+xml',svg]))
const ttl = 2*60*60*1000
setInterval(()=>{for(const [id,r] of rooms)if(Date.now()-r.active>ttl)rooms.delete(id)},60000).unref()
function round(n){
  return {n,picks:[null,null],turn:null,winner:null,guess:null,again:[false,false],messages:[]}
}
function play({room,token,action,value,n,step}){
  if(typeof token!=='string'||!/^\w{32}$/.test(token))return {error:'Invalid player'}
  if(action==='create'){
    room=randomBytes(12).toString('hex')
    rooms.set(room,{...round(1),tokens:[token],seen:[],step:0})
  }
  const r=rooms.get(room)
  if(!r)return {error:'Room expired'}
  if(action==='join' && r.tokens.length===1 && token!==r.tokens[0])r.tokens.push(token)
  const me=r.tokens.indexOf(token), other=1-me
  if(me<0)return {error:'Room full'}
  r.active=r.seen[me]=Date.now()
  const card=Number.isInteger(value)&&value>=0&&value<48
  if(r.n===n){
    if(action==='chat'&&typeof value==='string'&&value.trim()){
      r.messages.push([me,value.trim().slice(0,300)])
      if(r.messages.length>100)r.messages.shift()
    }
    if(action==='pick'&&card&&r.picks[me]===null){
      r.picks[me]=value
      if(r.picks[other]!==null)r.turn=(n-1)%2
    }
    if(r.turn===me&&r.step===step){
      if(action==='pass'){r.turn=other;r.step++}
      if(action==='guess'&&card){
        r.guess=value
        r.winner=r.picks[other]===value?me:other
        r.turn=null
      }
    }
    if(action==='again'&&r.winner!==null){
      r.again[me]=true
      if(r.again[other])Object.assign(r,round(n+1))
    }
  }
  return {room,me,n:r.n,step:r.step,turn:r.turn,winner:r.winner,guess:r.guess,
    pick:r.picks[me],ready:r.picks[other]!==null,reveal:r.winner===null?null:r.picks[other],
    again:r.again,joined:r.tokens.length===2,online:Date.now()-r.seen[other]<15000,messages:r.messages}
}
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  if(req.method==='POST'&&req.url==='/game'&&req.headers['content-type']==='application/json'){
    try{
      let data=''
      req.setEncoding('utf8')
      for await(const part of req){data+=part;if(data.length>4096)throw Error()}
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(play(JSON.parse(data))))
    }catch{res.writeHead(400).end()}
    return
  }
  const file=files.get(req.url.split('?')[0])
  if(!file)return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':file[0]}).end(file[1])
}).listen(process.env.PORT||3000,()=>console.log('FaceOff ready'))
