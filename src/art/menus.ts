import {Atlas,rect,text} from './signs'
import {wrap} from './addresses'

// Columns match the actual props: fish balls, noodles, egg waffles,
// cold drinks, bamboo steamers and hot buns. A price board is paired
// with a different brush-lettered trading name along the cart.
const menu:[string,string,number,string][][]=[
  [
    ['手打魚蛋','FISH BALLS',15,'潮生記'],['鮮蝦雲吞麵','WONTON NOODLES',38,'金碗麵家'],
    ['原味雞蛋仔','EGG WAFFLES',20,'街角小食'],['冰凍奶茶','ICED MILK TEA',18,'金壺茶檔'],
    ['鮮蝦餃','HAR GOW',28,'蝦仔點心'],['菠蘿油','BUTTER BUN',16,'晨光餅舖']
  ],[
    ['咖喱雙拼','CURRY DUO',22,'南記咖喱'],['牛腩麵','BEEF BRISKET',42,'三哥牛腩'],
    ['朱古力脆蛋','COCOA WAFFLES',26,'脆卜卜'],['凍檸茶','LEMON TEA',16,'柑仔茶檔'],
    ['蟹籽燒賣','SIU MAI',24,'和味小館'],['奶黃包','CUSTARD BUNS',19,'小麥堂']
  ],[
    ['香辣魚蛋','SPICY FISH BALLS',18,'辣椒仔'],['魚片河粉','FISH HO FUN',32,'好記粉麵'],
    ['芝士雞蛋仔','CHEESE WAFFLES',27,'街坊蛋記'],['紅豆冰','RED BEAN ICE',23,'銀河冰檔'],
    ['灌湯餃','SOUP DUMPLING',30,'蒸功夫'],['椰蓉包','COCONUT BUNS',14,'金穗包點']
  ],[
    ['沙嗲魚丸','SATAY SKEWERS',16,'海角沙嗲'],['雙丸米線','RICE NOODLES',35,'兩兄弟'],
    ['麻糬格仔餅','MOCHI WAFFLES',28,'甜格子'],['凍鴛鴦','YUEN YEUNG',19,'一對兒'],
    ['潮州粉果','CHIU CHOW DIM SUM',23,'百福居'],['雪山叉燒包','BBQ PORK BUNS',26,'炭爐老店']
  ],[
    ['金黃魚蛋','GOLDEN SKEWERS',17,'旺記魚蛋'],['蝦子撈麵','SHRIMP ROE NOODLES',39,'細蓉館'],
    ['紫薯雞蛋仔','YAM WAFFLES',25,'紫薯仔'],['鮮榨橙汁','ORANGE JUICE',24,'果味站'],
    ['珍珠丸子','PEARL BALLS',25,'珍珍蒸籠'],['脆皮奶油包','CREAM BUNS',21,'暖暖麵包']
  ],[
    ['花枝魚丸','CUTTLEFISH BALLS',23,'阿水小食'],['鮮菇湯麵','MUSHROOM NOODLES',31,'素心麵檔'],
    ['黑芝麻脆餅','SESAME WAFFLES',24,'黑白配'],['青檸梳打','LIME SODA',21,'泡泡水吧'],
    ['鳳城蒸餃','STEAMED GYOZA',29,'小滿餃坊'],['紅豆菠蘿包','RED BEAN BUNS',18,'紅豆坊']
  ],[
    ['陳皮魚蛋','CITRUS FISH BALLS',19,'大澳仔'],['叉燒湯米','PORK VERMICELLI',36,'得意麵館'],
    ['花生格仔餅','PEANUT WAFFLES',22,'鐵板餅屋'],['芒果冰沙','MANGO SLUSH',26,'芒果妹'],
    ['帶子餃','SCALLOP DUMPLINGS',33,'好好味'],['鹹蛋黃包','GOLDEN BUNS',21,'好時光']
  ],[
    ['秘製雙丸','HOUSE SPECIAL',20,'球記熟食'],['香辣魚麵','SPICY FISH NOODLES',38,'辣妹子'],
    ['蜜糖雞蛋仔','HONEY WAFFLES',23,'金蜂巢'],['涼粉冰','GRASS JELLY',20,'沁涼甜品'],
    ['瑤柱燒賣','CONPOY SIU MAI',31,'蒸心記'],['芝麻餐包','SESAME ROLLS',15,'小烤箱']
  ]
]
const paint=['#af2736','#197e74','#bd6224','#235477','#a43f53','#b34b27','#165056','#9e2026']
const brush='"STKaiti","KaiTi","Songti TC","Microsoft JhengHei",serif'
export function menuId(block:number,kind:number){
  return 6*wrap(block+3*kind,menu.length)+kind
}

export function menus(a:Atlas){
  const dishes=menu.flat()
  for(const [n,[title,en,price]] of dishes.entries()){
    a.add('food'+n,244,84,(c,w,h)=>{
      const row=Math.floor(n/6),k=n%6
      const color=paint[(k*3+row)%paint.length]
      const light=(k+row)%3===2
      const ink=light?color:'#ffefd4',base=light?'#ecd9ac':color
      const left=(row+k)%4===1,x=left?156:84,t=left?10:163
      rect(c,0,0,w,h,4,'#efcd8d')
      rect(c,3,3,w-6,h-6,2,base)
      text(c,title,x,33,41,ink,141,820,row%2===1?brush:undefined)
      text(c,en,x,65,14,light?'#502b29':'#ffdc96',143,700,'Arial')
      const round=(row+k*3)%3===0
      rect(c,t,9,70,66,round?34:5,light?color:'#ffdc87')
      text(c,'$'+price,t+35,44,31,light?'#ffeaaf':'#591f24',60,800,'Arial')
    })
  }
  for(const [n,[,,,brand]] of dishes.entries()){
    a.add('cart'+n,120,38,(c,w,h)=>{
      const ink=n%3===2?'#612222':'#ffdb91'
      rect(c,0,0,w,h,2,n%3===2?'#dfc596':n%2?'#222d32':'#641f24')
      for(const y of [3,h-4])rect(c,4,y,w-8,1,0,ink)
      text(c,brand,60,20,24,ink,97,800,brush)
    })
  }
}
