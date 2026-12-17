const $=s=>document.querySelector(s)
const names='Alex Mia Leo Zoe Max Ivy Noah Ruby Finn Luis Kai Ella Theo Maya Ben Nina Sam Jade Hope Lily Olive Ava Eli Cleo Luca Gia Ezra Ada Milo Rosa Nico Emma Joy Iris Arlo Tess Jude Remy Axel Lucy Liv Evan Dean Miles Ari Sara Belle Vic'.split(' ')

const colors='ffbb8c bca9ff 80d9cc f49cb3 92caff ffd781 e7aaf3 8ee0ae'.split(' ')
const bg=i=>'--bg:#'+colors[(i+3*Math.floor(i/8))%8]
const picture=i=>'<span class="picture" style="'+bg(i)+'"><img alt="" src="/face/'+i+'"></span>'
const icon=name=>'<i style="--icon:url(/'+name+'.svg)"></i>'
for(const i of document.querySelectorAll('i'))i.style.setProperty('--icon','url(/'+i.dataset.i+'.svg)')
const canvas=$('canvas'),ctx=canvas.getContext('2d')
ctx.fillStyle='#ffffff0b'
ctx.beginPath();ctx.arc(13,13,1,0,7);ctx.fill()
document.body.style.backgroundImage='url('+canvas.toDataURL()+')'
const grid=$('#grid'),dialog=$('dialog'),input=$('form input')
grid.innerHTML=names.map((name,i)=>'<button class="card" style="--delay:'+i*4+'ms">'+picture(i)+'<b>'+name+'</b></button>').join('')
let room=new URLSearchParams(location.search).get('room')
const token=localStorage.faceoff ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
let state,guessing=false,locks=new Set(),stopped=false,offline=false,muted=localStorage.mute==='1',audio,timer
function beep(freq=580){
  if(muted)return
  audio??=new AudioContext()
  const osc=audio.createOscillator(),gain=audio.createGain()
  osc.frequency.value=freq
  gain.gain.value=.05
  gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.16)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.17)
}
function toast(t){
  clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2700)
}
function modal(body,label,ok){
  $('#content').innerHTML=body+(label?'<button class="primary" id="confirm">'+label+'</button>':'')
  if(label)$('#confirm').onclick=()=>{dialog.close();ok()}
  dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>modal('<h3>How to play</h3><p>Invite a friend and pick a secret face. You can both choose the same one.</p><p>On your turn, ask one yes or no question in chat or out loud. Your opponent answers honestly.</p><p>Tap faces to lock or unlock them privately. Choose End turn after the answer.</p><p>Instead of asking, make a final guess. A wrong guess gives your opponent the win.</p>','Got it',()=>{})
function soundIcon(){
  $('#sound').innerHTML=icon(muted?'volume-x':'volume-2')
  $('#sound').ariaLabel=muted?'Enable sound':'Mute sound'
}
soundIcon()
$('#sound').onclick=()=>{muted=!muted;localStorage.mute=+muted;soundIcon();beep()}
$('#invite').onclick=async()=>{
  if(!state)return toast('Connecting…')
  try{await navigator.clipboard.writeText(location.href);toast('Invite link copied!')}
  catch{
    modal('<h3>Invite a friend</h3><p>Copy this link and share it with one friend.</p><input aria-label="Invite link" readonly>')
    const link=$('#content input')
    link.value=location.href
    link.onclick=()=>link.select()
    link.select()
    if(document.execCommand?.('copy')){dialog.close();toast('Invite link copied!')}
  }
}
let queue=Promise.resolve()
function act(action,value){
  const payload={room,token,action,value,n:state?.n,step:state?.step}
  queue=queue.then(async()=>{
    if(stopped)return
    try{
      const res=await fetch('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)})
      if(!res.ok)throw Error()
      const next=await res.json()
      if(next.error){
        stopped=true
        modal('<h3>'+next.error+'</h3><p>Start a new game to invite a friend.</p>','New game',()=>location.assign('/'))
        $('#close').hidden=true;dialog.oncancel=e=>e.preventDefault()
        return
      }
      if(!room){room=next.room;history.replaceState(null,'','?room='+room)}
      if(!offline&&JSON.stringify(next)===JSON.stringify(state))return
      const prev=state
      state=next;offline=false
      if(prev?.n!==state.n){
        guessing=false
        locks=new Set(JSON.parse(sessionStorage[lockKey()]||'[]'))
        if(prev)dialog.close()
      }
      if(prev&&prev.turn!==state.turn){guessing=false;beep(780)}
      draw()
      if(!prev||JSON.stringify(prev.messages)!==JSON.stringify(state.messages)){
        messages()
        if(prev&&state.messages.at(-1)?.[0]===1-state.me){
          beep(440)
          if($('#messages').getBoundingClientRect().top>innerHeight-65)
            toast('Opponent · '+state.messages.at(-1)[1].slice(0,70))
        }
      }
      if(state.winner!==null&&prev?.winner==null)result()
    }catch(e){
      console.error(e)
      offline=true
      $('#status').textContent='Reconnecting…'
      if(state&&action!=='poll')toast('Connection lost. Check your move.')
    }
  })
  return queue
}
const lockKey=()=>room+'-'+state.n
function secret(selector,id,ready){
  const el=$(selector)
  el.classList.toggle('filled',id!==null)
  el.style.cssText=id===null?'':bg(id)
  el.innerHTML=id===null?(ready?icon('lock-keyhole'):'?'):'<img alt="'+names[id]+'" src="/face/'+id+'">'
  el.title=id===null?(ready?'Ready':'Choosing'):names[id]
}
function draw(){
  const {me,pick,ready,reveal,joined,online,turn,winner,again}=state
  const playing=turn!==null,finished=winner!==null
  $('#players').textContent=joined?'2 / 2':'1 / 2'
  secret('#mine',pick,false);secret('#theirs',reveal,ready)
  $('#prompt').textContent=finished?(winner===me?'You won!':'Opponent won'):guessing?'Guess their character':playing?'Lock or unlock faces':pick===null?'Choose your character':'You chose '+names[pick]
  $('#count').innerHTML=icon('grid-2x2')+(playing?(48-locks.size)+' left':'48 faces')
  $('#status').className=online?'live':''
  $('#status').textContent=finished?'Their character was '+names[reveal]:!joined?'Waiting for opponent…':!online?'Opponent offline':playing?(turn===me?'Your turn':"Opponent’s turn"):ready?'Opponent is ready':'Opponent is choosing…'
  const actions=$('#actions')
  actions.replaceChildren()
  function button(text,cb,primary=false){
    const b=document.createElement('button');b.textContent=text;b.onclick=cb
    if(primary)b.className='primary'
    actions.append(b)
  }
  if(turn===me){
    button(guessing?'Cancel':'Make guess',()=>{guessing=!guessing;draw()})
    if(!guessing)button('End turn',()=>act('pass'),true)
  }
  if(finished){
    button('Result',result)
    if(!again[me])button(again[1-me]?'Accept rematch':'Play again',()=>act('again'),true)
    else actions.append('Waiting…')
  }
  Array.from(grid.children).forEach((card,i)=>{
    card.classList.toggle('locked',playing&&!guessing&&locks.has(i))
    card.disabled=!playing&&pick!==null
    card.ariaLabel=(guessing?'Guess ':playing?(locks.has(i)?'Unlock ':'Lock '):'Select ')+names[i]
  })
}
function result(){
  const {winner,me,reveal,guess}=state
  modal(picture(reveal)+'<h3>'+(winner===me?'You won!':'Opponent won')+'</h3><p>Final guess was '+names[guess]+'. Your opponent chose '+names[reveal]+'.</p>','View board',()=>{})
}
Array.from(grid.children).forEach((card,i)=>card.onclick=()=>{
  if(!state||offline)return
  beep()
  if(state.pick===null||guessing){
    const final=guessing
    modal(picture(i)+'<h3>'+(final?'Guess ':'Choose ')+names[i]+'?</h3><p>'+(final?'A wrong guess loses the round.':'Only you can see your choice.')+'</p>',final?'Confirm guess':'Confirm character',()=>act(final?'guess':'pick',i))
  }else if(state.turn!==null){
    if(!locks.delete(i))locks.add(i)
    sessionStorage[lockKey()]=JSON.stringify([...locks]);draw()
  }
})
function messages(){
  const list=$('#messages')
  list.innerHTML=state.messages.length?'':'<div class="empty">'+icon('messages-square')+'No messages yet</div>'
  for(const [who,text] of state.messages){
    const p=document.createElement('div'),label=document.createElement('b')
    label.textContent=who===state.me?'You  ':'Opponent  '
    if(who!==state.me)label.className='other'
    p.append(label,text);list.append(p)
  }
  list.scrollTop=list.scrollHeight
}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(state&&!offline&&input.value.trim()){act('chat',input.value);input.value=''}
}
document.onkeydown=e=>{
  if(e.key==='f'&&e.target.tagName!=='INPUT'&&!e.ctrlKey&&!e.metaKey){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()
  }
}
window.render_game_to_text=()=>JSON.stringify({...state,guessing,locked:[...locks],board:'Row major from top left, '+getComputedStyle(grid).gridTemplateColumns.split(' ').length+' columns',names})
window.advanceTime=()=>{if(state)draw()}
async function poll(){
  await act(state?'poll':room?'join':'create')
  if(!stopped)setTimeout(poll,900)
}
poll()

