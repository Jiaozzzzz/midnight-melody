import {blocksPerZone,zones} from '../circuit'

// Reading order of the nine sheets in hk-windows.webp. Each name belongs
// to exactly one illustration. The third field is a shared paint recipe;
// projecting signs also have a different inscription over the actual door.
export const shops:readonly [string,string,number,string?][]=[
  ['金龍冰室','KAM LUNG CAFÉ',0,'絲襪奶茶  ·  西多士'],
  ['海風花店','SEABREEZE FLORIST',14],
  ['德興燒味','TAK HING ROAST',16,'明爐燒味  ·  外賣'],
  ['霓虹唱片','NEON RECORDS',6],
  ['小花餅家','BLOSSOM BAKERY',3,'每日新鮮出爐'],
  ['永安堂','WING ON',5,'參茸海味  ·  藥材'],
  ['彩色印務','COLOUR PRINT',4],
  ['紙月書房','PAPER MOON BOOKS',17],

  ['星光戲院','STAR CINEMA',1,'午夜場  ·  今晚放映'],
  ['金魚街水族','GOLDFISH CORNER',10],
  ['菲林社','SILVER GRAIN',23],
  ['美都理髮','MIDO BARBER',7,'上海理髮  ·  修面'],
  ['四季果欄','FOUR SEASONS',8],
  ['港島電器','ISLAND ELECTRIC',7],
  ['三彩堂文具','TRICOLOUR',22],
  ['寶成鐘錶','PO SHING WATCHES',23,'古董鐘錶  ·  專業維修'],

  ['深夜餃子','DUMPLING HOUSE',8,'手包水餃  ·  香煎鍋貼'],
  ['向陽茶餐廳','SUNRISE CAFÉ',2,'菠蘿油  ·  凍檸茶'],
  ['添記海鮮','TIM KEE SEAFOOD',10],
  ['月滿樓','MOON PALACE',12,'茗茶  ·  點心  ·  海鮮'],
  ['余記涼茶','YU KEE HERBAL TEA',18,'古法煎製  ·  龜苓膏'],
  ['正記士多','CHING KEE STORE',17],
  ['翠湖麵家','JADE LAKE NOODLES',21,'鮮蝦雲吞  ·  竹昇麵'],
  ['蜜桃洋菓子','PEACH PATISSERIE',3],

  ['錦華戲服','KAM WAH OPERA',13,'粵劇戲服  ·  醒獅紮作'],
  ['花燈記','LANTERN LANE',9],
  ['粵瓷莊','CANTON PORCELAIN',4],
  ['麗華旗袍','LAI WAH SILK',14,'度身訂造  ·  刺繡'],
  ['小城模型','LITTLE CITY',7],
  ['福安大押','FOOK ON PAWN',12],
  ['雨晴傘行','SUN & RAIN',18],
  ['樂聲琴行','MELODY MUSIC',19,'中西樂器  ·  琴室'],

  ['小輪旅遊','FERRY TRAVEL',2,'九龍  ↔  港島'],
  ['紅帆船藝','RED SAILS',15],
  ['華都旅店','WAH TO HOTEL',13,'客房  ·  旅客服務'],
  ['白浪洗衣','WHITE WAVE',7],
  ['藍調小館','BLUE NOTE CAFÉ',19],
  ['海鹽雪糕','SEA SALT ICES',17],
  ['常樂花藝','CHONG LOK FLORIST',20],
  ['海灣茶座','HARBOUR LOUNGE',15,'臨海雅座  ·  晚茶'],

  ['星際機舖','STAR ARCADE',4,'街機  ·  懷舊遊戲'],
  ['抱抱公仔','HUG & CO.',3],
  ['飛躍波鞋','FLY HIGH',7],
  ['光明眼鏡','BRIGHT OPTICAL',22,'專業驗眼  ·  配鏡'],
  ['順風單車','TAILWIND CYCLES',6],
  ['永利皮具','WING LEE LEATHER',12],
  ['弦音結他','SIX STRINGS',1],
  ['老街藤器','OLD STREET RATTAN',21],

  ['永興五金','WING HING METAL',22],
  ['廣源海味','KWONG YUEN',16],
  ['玉緣珠寶','JADE & CORAL',2],
  ['童年糖果','SUGAR BOX',3],
  ['墨香齋','INK STONES',18],
  ['南山盆景','SOUTH HILL',14],
  ['炭香煲仔飯','CLAY POT KITCHEN',0,'生炒臘味  ·  窩蛋牛肉'],
  ['花好月圓','MOONCAKES',13],

  ['仁安藥行','YAN ON PHARMACY',11,'中西藥品  ·  參茸補品'],
  ['藍玫瑰花室','BLUE ROSE',15],
  ['零卡咖啡','MIDNIGHT LATTE',1],
  ['珍寶酒家','JUMBO RESTAURANT',13,'一盅兩件  ·  傳統茶樓'],
  ['日落畫廊','SUNSET GALLERY',19],
  ['海記漁具','HOI KEE TACKLE',10],
  ['月光郵局','MOON MAIL',3],
  ['星河天文社','STARGAZERS',23],

  ['銀幕沖印','SILVER SCREEN',4],
  ['巧手改衣','FINE STITCH',16],
  ['通達鎖業','TUNG TAT KEYS',2],
  ['榮記傢俬','WING KEE',23],
  ['紫荊絲印','BAUHINIA PRINT',14],
  ['鴻運船務','HUNG WAN MARINE',7],
  ['白鴿信社','DOVE EXPRESS',18],
  ['步步鞋匠','THE COBBLER',0]
]

export const wrap=(n:number,count:number)=>(n%count+count)%count

// One address from each roll at most per 24 m block. Coprime lengths
// scramble neighbours on later passes. The widest street shot spans 11
// blocks; advance by *absolute* block, even on the first block of a lap.
export const rolls=[
  [0,8,5,31,20,24,16,59,56,40,34,22],             // vertical
  [17,4,15,2,27,11,19,54,43,32,39],                 // cantilever
  [29,9,25,38,58,18,3,57,10,36,37,50,1],             // upper emblems
  [12,21,7,45,51,14,30,49,41,33,55,60],            // awnings
  [13,26,44,46,52,28,23,53,61,63,42,47,62],
  [6,64,66,68,35,70,65,71,48,67,69]                  // after-hours workshops
]

export function tenant(block:number,roll:number){
  const book=rolls[roll]
  return book[wrap(block,book.length)]
}

// Read each side far to near. Keep projecting signs staggered across
// the carriageway. The harbour only has a built-up left bank.
const rows=[
  [0,4,2, 5,1,3], [3,1,5, 2,4,0],
  [4,2,1, 0,3,5], [1,3,0, 5,2,4],
  [5,0,3, 4,1,2], [2,4,1, 3,0,5]
]
export const frontageRoll=(tile:number,slot:number)=>rows[tile][slot]

// Three neighbourhoods per district. The sequence determines the roofline,
// placement of stalls, trees, light boxes and passengers, never shop identity.
// No fit-out returns within four blocks, even on opposite sides. Keep
// the flower and cinema entrances free of tall projecting boards.
// Alternate dressings preserve every zebra crossing, terrace and station
// anchor. The first one is the title street, shared with the film.
const walks=[
  '0143520134250341253410235',
  '4523104312430521053410253',
  '2503142354210341053410235',
  '2103540312430541253410253',
  '2143504352410321053410235',
  '0543124532450321053410231',
  '4123502354230541053410231',
  '4103542134250321053410253',
  '0523140534210341253410253'
].map(s=>Array.from(s,Number))
// Each district has the same twelve crossing sites. Even tile rotations
// preserve their positions; the road paint and the street names follow them.
export const hasSignal=(tile:number)=>tile%2===0
export const junctions=walks[0].flatMap((tile,i)=>hasSignal(tile)?[i]:[])
export const streetNumber=(block:number)=>junctions.indexOf(wrap(block,blocksPerZone))

export function streetTile(block:number,zone:number,seed=0){
  const local=wrap(block,blocksPerZone)
  const lap=Math.floor(block/(blocksPerZone*zones.length))
  const walk=walks[!seed||block<0?0:1+((seed>>>8)+zone*3+lap)%(walks.length-1)]
  return (walk[local]+2*zone)%rows.length
}
