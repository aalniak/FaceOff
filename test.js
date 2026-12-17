import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
test('two players, chat, private locks, correct and incorrect guesses',async t=>{
  mkdirSync('output',{recursive:true})
  const server=fork('./server.js',[],{silent:true,env:{...process.env,PORT:4312}})
  t.after(()=>server.kill())
  await once(server.stdout,'data')
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const a=await browser.newPage({permissions:['clipboard-read','clipboard-write']})
  const b=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  for(const page of [a,b]){
    page.setDefaultTimeout(5500)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  }
  const read=p=>p.evaluate(()=>JSON.parse(window.render_game_to_text()))
  async function pick(p,i){
    await p.locator('.card').nth(i).click()
    await p.click('#confirm')
    await p.waitForSelector('#mine img')
  }
  await a.goto('http://127.0.0.1:4312')
  await a.waitForURL('**/?room=*')
  await a.waitForTimeout(600)
  await a.screenshot({path:'output/board.png'})
  await a.click('#help');await a.click('#confirm')
  await a.click('#sound');await a.click('#sound')
  await a.click('#invite')
  assert.equal(await a.evaluate(()=>navigator.clipboard.readText()),a.url())
  await b.goto(a.url())
  await b.waitForSelector('#theirs:has-text("?")')
  const c=await browser.newPage()
  await c.goto(a.url())
  await c.getByText('Room full').waitFor()
  await c.close()
  await pick(a,0);await pick(b,1)
  await a.getByText('End turn').waitFor()
  const outOfTurn=await b.request.post(new URL('/game',a.url()).href,{data:{
    room:(await read(a)).room,token:await b.evaluate(()=>localStorage.faceoff),
    action:'guess',value:0,n:1,step:0
  }})
  const response=await outOfTurn.json()
  assert.equal(response.winner,null)
  assert.equal(response.turn,0)
  assert.equal(response.reveal,null)
  assert.equal(response.picks,undefined)
  assert.equal((await read(b)).reveal,null)
  await a.click('.card')
  await a.reload()
  await a.waitForSelector('.locked')
  assert.deepEqual((await read(b)).locked,[])
  await a.fill('form input','Glasses?')
  await a.press('form input','Enter')
  await b.locator('#messages').getByText('Glasses?').waitFor()
  await a.screenshot({path:'output/play.png'})
  await a.click('.locked')
  assert.deepEqual((await read(a)).locked,[])
  await a.getByText('End turn').click()
  await b.getByText('Make guess').click()
  await b.screenshot({path:'output/phone.png',fullPage:true})
  await b.getByText('Cancel').click()
  await b.getByText('Make guess').click()
  await b.click('.card');await b.click('#confirm')
  await b.waitForSelector('dialog[open] h3')
  assert.equal((await read(b)).winner,1)
  for(const p of [a,b]){
    await p.getByText('View board').click()
    await p.click('#actions .primary')
  }
  await a.getByText('Choose your character').waitFor()
  await pick(a,2);await pick(b,3)
  await b.getByText('Make guess').click()
  await b.click('.card');await b.click('#confirm')
  await b.waitForSelector('dialog[open] h3')
  assert.equal((await read(b)).winner,0)
  assert.deepEqual(errors,[])
})


