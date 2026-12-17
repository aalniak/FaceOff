import {createAvatar} from '@dicebear/core'
import * as style from '@dicebear/avataaars'

// Each trait column is shuffled independently, keeping the group sizes balanced.
let seed = 932
function shuffled(values) {
  const deck = Array.from({length:48}, (_,i)=>values.split(' ')[i % values.split(' ').length])
  for(let i=47;i>0;i--){
    seed = seed * 16807 % 2147483647
    const j = Math.floor(seed / 2147483647 * (i+1))
    ;[deck[i],deck[j]] = [deck[j],deck[i]]
  }
  return deck
}
const traits = {
  skinColor: shuffled('ffdbb4 edb98a d58c59 8d5135'),
  hairColor: shuffled('31232b 854527 f5c04a c74620 ece6df 31232b'),
  top: shuffled('shortWaved bob hat bun fro straight01 winterHat1 curly shortFlat miaWallace winterHat03 shortCurly'),
  hatColor: shuffled('e9495c 384a77 228c86'),
  eyes: shuffled('default happy side default wink default'),
  mouth: shuffled('smile default twinkle smile'),
  eyebrows: shuffled('defaultNatural raisedExcitedNatural upDownNatural default'),
  clothing: shuffled('hoodie collarAndSweater shirtCrewNeck overall'),
  clothesColor: shuffled('3d509f ef5160 1b948a ffaf21 7245b8 343444'),
  glasses: shuffled('none round none prescription02 none sunglasses'),
  beard: shuffled('none none beardMedium none none moustacheMagnum')
}
// Distribute facial hair across short styles, curls and hats.
for (const [a,b] of [[1,9],[8,34],[16,41],[17,24],[18,44],[19,47]]) {
  [traits.beard[a],traits.beard[b]]=[traits.beard[b],traits.beard[a]]
}
export const portraits = Array.from({length:48},(_,i)=>{
  const {beard,glasses,...options} = Object.fromEntries(Object.entries(traits).map(([k,v])=>[k,[v[i]]]))
  return createAvatar(style,{
    seed:String(i), style:['default'], ...options,
    accessoriesProbability:glasses[0]==='none'?0:100,
    accessories:glasses[0]==='none'?['round']:glasses, accessoriesColor:['272537'],
    facialHairProbability:beard[0]==='none'?0:100,
    facialHair:beard[0]==='none'?['beardMedium']:beard, facialHairColor: options.hairColor
  }).toString()
})

