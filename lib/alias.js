// 영어로 등록된 이름을 한글로도 찾게 하는 표. 왼쪽 낱말이 이름에 있으면 오른쪽으로 바꿔 별칭을 만든다.
const TABLE = `
Atobarrier 365 Cream=아토베리어 365 크림|Aestura=에스트라|AirPods Pro=에어팟 프로|Apple=애플|Canon=캐논|Samsung Electronics=삼성전자|Samsung=삼성|Galaxy Buds=갤럭시 버즈|Galaxy Ring=갤럭시 링|The Freestyle 2nd Gen=더 프리스타일 2세대
Phonak=포낙|Oticon=오티콘|Osulloc=오설록|KONG=콩|Royal Canin=로얄캐닌|Indoor=인도어|Kitten=키튼|Salomon=살로몬|Decathlon=데카트론|Kawai=가와이|Cort=콜트|Lenovo ThinkPad=레노버 씽크패드|Carbon=카본
Sony=소니|Nikon=니콘|AMD Ryzen=AMD 라이젠|Switch 2=닌텐도 스위치 2|Steam Deck=스팀덱|SmartThings=스마트싱스|TP-Link=티피링크|Tapo=타포|Deco=데코|Aqara=아카라|ASUS ProArt=에이수스 프로아트|Jetstream=제트스트림|Ziwi Peak=지위픽|Loake=로크
Twinings=트와이닝|TWG=티더블유지|MyProtein=마이프로틴|GoodNotes=굿노트|Hyundai Palisade=현대 팰리세이드|Orion Pocachip Original=오리온 포카칩 오리지널|Giant=자이언트|Trek=트렉|Specialized=스페셜라이즈드|Godiva=고디바|Dexcom=덱스콤
Daniel Smith=다니엘 스미스|Holbein=홀베인|FURminator=퍼미네이터|TaylorMade=테일러메이드|Ping=핑|Callaway=캘러웨이|Red Bull Sugarfree=레드불 슈가프리|Breville=브레빌|Bambino Plus=밤비노 플러스|Barista Express=바리스타 익스프레스|Litter Robot=리터로봇
Aqua Marina=아쿠아마리나|Michelin CrossClimate=미쉐린 크로스클라이밋|Gucci=구찌|Guinness Draught=기네스 드래프트|Smith Optics=스미스|Cartier=까르띠에|Stone Henge=스톤헨지|Signia=시그니아|Dyson=다이슨|Longines=론진
ACUVUE OASYS 1-Day with HydraLuxe=아큐브 오아시스 원데이|Acuvue Oasys 1-Day for Astigmatism=아큐브 오아시스 원데이 난시용|Yonex=요넥스|Victor=빅터|Toyota Sienna=토요타 시에나|Sanrio characters=산리오 캐릭터즈|Synology=시놀로지|Romand=롬앤|Arc'teryx=아크테릭스|Patagonia=파타고니아
CREMA Pebble=크레마 페블|Crema Palette=크레마 팔레트|SPAO=스파오|BabyBjörn Mini=베이비뵨 미니|Ergobaby=에르고베이비|DJI Mini=디제이아이 미니|Osmo Action=오즈모 액션|Mavic=매빅|Häagen-Dazs=하겐다즈|XGIMI MoGo=엑스지미 모고|BYC=비와이씨|Evian=에비앙
Logitech=로지텍|keyboard=키보드|Leatherman Wave=레더맨 웨이브|Oakley=오클리|Ray-Ban=레이밴|Manic Panic=매닉패닉|Hermès=에르메스|Burberry=버버리|Byredo Blanche=바이레도 블랑쉬|Ohora=오호라|Cetaphil=세타필|COS=코스|Gillette=질레트|Titleist Apparel=타이틀리스트 어패럴
Philips Sonicare=필립스 소닉케어|Oral-B=오랄비|Dr.G=닥터지|Sidiz=시디즈|Arena=아레나|Vuori=뷰오리|Speedo=스피도|The Class=더클래스|3M=쓰리엠|LLUMAR=루마|Gyeon Quartz=기온쿼츠|BlackYak Kids=블랙야크 키즈|COSRX=코스알엑스|CeraVe Moisturizing Cream=세라비 모이스처라이징 크림|Yamaha=야마하
`.trim().split(/[|\n]/).map((x) => x.split('=')).sort((a, b) => b[0].length - a[0].length);

export function aliasOf(name) {
  let s = name, hit = false;
  for (const [en, ko] of TABLE) {
    const re = new RegExp(`(^|[^A-Za-z])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'i');
    if (re.test(s)) { s = s.replace(re, `$1${ko}`); hit = true; }
  }
  return hit && s !== name ? s.replace(/\s+/g, ' ').trim() : '';
}
