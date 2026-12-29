/* Stable shared language switching for Bohol Whale Shark. */
(function(){
 'use strict';
 var LANGS=[
  {code:'en',label:'English',flag:'🇺🇸'},
  {code:'ko',label:'한국어',flag:'🇰🇷'},
  {code:'zh-CN',label:'中文（简体）',flag:'🇨🇳'},
  {code:'es',label:'Español',flag:'🇪🇸'},
  {code:'fr',label:'Français',flag:'🇫🇷'},
  {code:'ja',label:'日本語',flag:'🇯🇵'}
 ];
 var ROOT_DOMAIN='.boholwhaleshark.com';
 var KEY='bw-language';
 var KO_PATH='/ko/';
 function isKoPath(){return location.pathname===KO_PATH||location.pathname==='/ko'||location.pathname.indexOf(KO_PATH)===0;}
 function setSavedLanguage(code){
  try{localStorage.setItem(KEY,code);}catch(e){}
 }
 function expireCookie(domain,path){
  var suffix=domain?';domain='+domain:'';
  document.cookie='googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;max-age=0;path='+path+suffix+';SameSite=Lax';
 }
 function clearTranslationCookies(){
  expireCookie('', '/');
  expireCookie(location.hostname, '/');
  expireCookie(ROOT_DOMAIN, '/');
  expireCookie('.www.boholwhaleshark.com','/');
  setSavedLanguage('en');
 }
 function writeTranslationCookie(code){
  /* One shared-domain cookie keeps the language consistent across www and apex URLs. */
  expireCookie('', '/');
  expireCookie(location.hostname, '/');
  expireCookie(ROOT_DOMAIN, '/');
  document.cookie='googtrans=/en/'+code+';path=/;domain='+ROOT_DOMAIN+';max-age=31536000;SameSite=Lax';
  setSavedLanguage(code);
 }
 function readLanguage(){
  if(isKoPath())return 'ko';
  var match=document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if(match){
   var cookieLang=decodeURIComponent(match[1]).split('/').pop();
   if(LANGS.some(function(item){return item.code===cookieLang;}))return cookieLang;
  }
  try{
   var saved=localStorage.getItem(KEY);
   if(saved&&LANGS.some(function(item){return item.code===saved;}))return saved;
  }catch(e){}
  return 'en';
 }
 function chooseLanguage(code){
  if(!LANGS.some(function(item){return item.code===code;}))return;
  var koPath=isKoPath();
  var homePath=koPath||location.pathname==='/'||location.pathname==='/index.html';
  /* Korean has a dedicated static page at /ko/; switch between / and /ko/ on the homepage. */
  if(code==='ko'&&homePath){
   setSavedLanguage('ko');
   if(koPath)location.reload();else location.href=KO_PATH;
   return;
  }
  if(code==='en'&&koPath){
   clearTranslationCookies();
   location.href='/';
   return;
  }
  if(code==='en'){clearTranslationCookies();location.reload();return;}
  if(koPath){
   writeTranslationCookie(code);
   location.href='/';
   return;
  }
  writeTranslationCookie(code);
  /* Reload consistently so Google Translate starts from a clean page state. */
  location.reload();
 }

 function applyCuratedLanguage(){
  var code=readLanguage();var historyTitle=document.getElementById('historyTitle');if(historyTitle){var historyTitles={en:'Past field<br><em>conditions.</em>',ko:'지난 현장<br><em>기록</em>', 'zh-CN':'往期现场<br><em>记录</em>',ja:'過去の現地<br><em>レポート</em>',es:'Informes<br><em>anteriores</em>',fr:'Archives des<br><em>conditions</em>'};historyTitle.setAttribute('translate','no');historyTitle.innerHTML=historyTitles[code]||historyTitles.en;}
  document.documentElement.classList.remove('bw-lang-en','bw-lang-ko','bw-lang-zh-CN','bw-lang-ja','bw-lang-es','bw-lang-fr');
  document.documentElement.classList.add('bw-lang-'+code);
  var heroTitle=document.querySelector('.hero-copy h1');
  var heroSub=document.querySelector('.hero-copy .script-line');
  var copy={
   en:{title:"Bohol <br><span>Whale Shark Watching.</span>",sub:"One unforgettable encounter."},
   ko:{title:"보홀 바다에서<br><span>고래상어를 만나다.</span>",sub:"평생 잊지 못할 특별한 순간"},
   'zh-CN':{title:"在薄荷岛的海中<br><span>邂逅鲸鲨。</span>",sub:"一生难忘的海洋体验"},
   ja:{title:"ボホールの海で<br><span>ジンベエザメに出会う。</span>",sub:"一生忘れられない特別な体験"}
  };

  var labels={
   "Today's Update":{ko:"오늘의 현장 소식","zh-CN":"今日现场动态",ja:"本日の現地情報"},
   "Tour Types":{ko:"투어 상품","zh-CN":"旅游套餐",ja:"ツアープラン"},
   "FAQ":{ko:"자주 묻는 질문","zh-CN":"常见问题",ja:"よくある質問"},
   "Explore Bohol":{ko:"보홀 더 알아보기","zh-CN":"探索薄荷岛",ja:"ボホールをもっと楽しむ"},
   "Explore More of Bohol":{ko:"보홀 더 둘러보기","zh-CN":"探索更多薄荷岛精彩体验",ja:"ボホールをもっと楽しもう"},
   "Whale Shark Journal":{ko:"고래상어 현장 일지","zh-CN":"鲸鲨现场日志",ja:"ジンベエザメ現地レポート"},
   "Book Now":{ko:"예약하기","zh-CN":"立即预订",ja:"今すぐ予約"},
   "Today's whale shark":{ko:"오늘의 고래상어","zh-CN":"今日鲸鲨动态",ja:"本日のジンベエザメ"},
   "conditions.":{ko:"현장 소식","zh-CN":"现场情况",ja:"現地情報"},
   "Four ways to enjoy":{ko:"고래상어 투어를 즐기는","zh-CN":"体验鲸鲨之旅的","ja":"ジンベエザメツアーを楽しむ"},
   "your whale shark experience.":{ko:"네 가지 방법.","zh-CN":"四种方式。",ja:"4つの方法。"},
   "Compare Our Tour Packages.":{ko:"투어 상품 비교","zh-CN":"比较旅游套餐",ja:"ツアープランを比較"},
   "Frequently asked questions":{ko:"자주 묻는 질문","zh-CN":"常见问题",ja:"よくある質問"},
   "Safety & encounter":{ko:"안전하고 배려하는","zh-CN":"安全且友善的",ja:"安全で思いやりのある"},
   "guidelines.":{ko:"관람 수칙","zh-CN":"观赏须知",ja:"観賞ルール"},
   "Good to know":{ko:"투어 전 알아두세요","zh-CN":"出发前须知",ja:"参加前に知っておきたいこと"},
   "before you go.":{ko:"출발 전 확인 사항","zh-CN":"出发前请了解",ja:"出発前にご確認ください"},
   "More ways to":{ko:"보홀을 더 특별하게","zh-CN":"探索更多方式",ja:"ボホールをもっと"},
   "experience Bohol.":{ko:"즐기는 방법","zh-CN":"体验薄荷岛之美",ja:"楽しもう"},
   "Guest Category":{ko:"요금 구분","zh-CN":"游客类别",ja:"料金区分"},
   "Preferred Contact Method":{ko:"연락받을 방법","zh-CN":"首选联系方式",ja:"連絡方法"},
   "Special Requests":{ko:"요청 사항","zh-CN":"特殊要求",ja:"ご要望・特記事項"},
   "Lead Guest Full Name (English)":{ko:"대표 예약자 영문 성명","zh-CN":"主要预订人英文姓名",ja:"予約代表者氏名（ローマ字）"},
   "Number of Guests":{ko:"예약 인원","zh-CN":"游客人数",ja:"参加人数"},
   "Tour Date":{ko:"투어 날짜","zh-CN":"游览日期",ja:"ツアー日"},
   "CONTINUE TO SECURE PAYMENT →":{ko:"결제 진행하기 →","zh-CN":"前往安全支付 →",ja:"安全な決済へ進む →"},
   "Cancellation & Refund Policy":{ko:"취소 및 환불 규정","zh-CN":"取消与退款政策",ja:"キャンセル・返金ポリシー"},
   "Terms and Conditions":{ko:"이용약관","zh-CN":"条款与条件",ja:"利用規約"},
   "Privacy Policy":{ko:"개인정보 처리방침","zh-CN":"隐私政策",ja:"プライバシーポリシー"},
   "Customer Service / Contact":{ko:"고객센터 / 문의","zh-CN":"客户服务 / 联系我们",ja:"カスタマーサポート / お問い合わせ"},
   "Dispute Resolution Policy":{ko:"분쟁 해결 정책","zh-CN":"争议解决政策",ja:"紛争解決ポリシー"}
  };
  if(labels[code]){
   var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   var node;
   while((node=walker.nextNode())){
    var key=node.nodeValue.trim();
    if(labels[code][key]){
     var parent=node.parentElement;
     if(parent)parent.setAttribute('translate','no');
     node.nodeValue=node.nodeValue.replace(key,labels[code][key]);
    }
   }
  }


  var extendedLabels={"en":{},"ko":{"BOHOL · PHILIPPINES":"보홀 · 필리핀","FIELD REPORT":"현장 리포트","Updated daily":"매일 업데이트","Today's Field Video":"오늘의 현장 영상","Daily Update":"일일 업데이트","Today's Field Report":"오늘의 현장 리포트","SEA / WAVE":"바다 / 파도 상태","Wave conditions":"파도 상태","WEATHER":"날씨","Morning conditions":"현지 날씨","VISIBILITY":"수중 시야","Water clarity":"물속 시야","CROWD":"방문객 혼잡도","Expected today":"오늘의 예상 혼잡도","Field conditions are updated daily.":"현장 상황은 매일 업데이트됩니다.","VIEW PAST CONDITIONS":"지난 현장 기록 보기","Browse previous daily reports, sea conditions and videos":"지난 날짜의 현장 리포트와 바다 상태, 영상을 확인해 보세요.","SECURE PAYMENTS":"안전한 결제","Processed by":"결제 처리","TOUR TYPES":"투어 종류","Four simple ways to book your whale shark experience in Bohol.":"보홀 고래상어 투어를 즐기는 네 가지 방법을 확인해 보세요.","01 / BASIC":"01 / 기본 상품","Ticket Only":"입장권만","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"교통편을 직접 준비하시는 분께 추천하는 가장 기본적인 입장권 상품입니다.","FILIPINO":"필리핀 국적","FOREIGNER":"외국인","VIEW DETAILS":"상세 보기","02 / TRANSFER":"02 / 픽업 포함","Pick-up & Drop-off":"픽업 & 드롭","A smooth door-to-door option with pickup and drop-off arranged for you.":"미팅 장소 왕복 이동이 포함되어 편리하게 이용할 수 있는 조인 투어입니다.","PICKUP":"픽업","DROP-OFF":"드롭","03 / PRIVATE":"03 / 단독 투어","Private Tour":"단독 투어","Keep the day entirely yours with a private setup built around your group.":"우리 일행만을 위한 전용 가이드와 차량으로 여유롭게 즐기는 투어입니다.","PRIVATE":"단독 진행","FLEXIBLE":"우리 일행 전용","04 / COMBO":"04 / 콤보 투어","Whale Shark + Napaling":"고래상어 + 나팔링","Make it a full ocean day by pairing the whale shark experience with Napaling.":"고래상어 관람과 나팔링 스노클링을 하루에 함께 즐기는 프라이빗 콤보입니다.","2 EXPERIENCES":"두 가지 체험","FULL DAY":"하루 일정","FIND YOUR PERFECT TOUR":"나에게 맞는 투어 찾기","Compare Our Tour Packages.":"투어 상품 비교","See what is included in each experience and choose the one that suits your trip.":"각 상품에 포함된 내용을 비교하고 여행 스타일에 맞는 투어를 선택해 보세요.","WHAT'S INCLUDED":"포함 사항 비교","GREAT VALUE":"합리적인 선택","VIP":"프라이빗","Whale shark admission ticket":"고래상어 관람 입장권","Required entrance / tour fees":"필수 입장료 및 투어 관련 비용","Transportation":"교통편","Not included":"불포함","Round-trip from meeting point":"미팅 장소 왕복 이동","Hotel pick-up & drop-off":"호텔 픽업 및 드롭","Guide service":"가이드 서비스","Local guide":"현지 가이드","Snorkeling equipment":"스노클링 장비","Mask & life jacket":"마스크 및 구명조끼","Fins, mask & life jacket":"오리발, 마스크 및 구명조끼","Underwater photography":"수중 촬영","Light snacks":"간단한 간식","Snorkeling at Napaling Reef":"나팔링 포인트 스노클링","Join-in tour":"조인 투어","Choose your tour":"투어 선택","Prices are per person. Pick-up & Drop-off is a join-in tour with a meeting point in the Panglao area. Private tour transportation is arranged from your hotel. All activities are subject to local operating rules and sea conditions.":"표시된 금액은 1인 기준입니다. 픽업 & 드롭 상품은 팡라오 지역 미팅 포인트에서 출발하는 조인 투어입니다. 단독 투어는 호텔 픽업으로 진행됩니다. 모든 일정은 현지 운영 규정과 해상 상황에 따라 변경될 수 있습니다.","THE EXPERIENCE":"고래상어 알아보기","Meet the ocean's":"바다의 거대한 친구","gentle giant.":"고래상어를 만나보세요.","The whale shark is the largest fish in the ocean — a calm, plankton-eating giant that moves through warm tropical waters. Despite its enormous size, it eats mainly tiny plankton and other small organisms.":"고래상어는 바다에서 가장 큰 어류로, 따뜻한 열대 바다를 유영하며 플랑크톤과 작은 생물을 먹고 살아가는 온순한 여과 섭식 동물입니다.","Seeing one in the water is a rare reminder of how extraordinary the marine world can be. The best encounter is a respectful one: observe, give it space, and let the animal decide where to go.":"바다에서 고래상어를 만나는 경험은 해양 생태계의 경이로움을 느끼게 해줍니다. 충분한 거리를 두고 관찰하며 고래상어가 스스로 움직일 수 있도록 배려해 주세요.","OUR OCEAN, OUR RESPONSIBILITY":"우리의 바다, 우리의 책임","Protect the giants.":"고래상어를 보호해 주세요.","Preserve the blue.":"푸른 바다를 지켜주세요.","Whale sharks are wild animals, not attractions that can be directed or controlled. Their future depends on healthy oceans and responsible human behavior.":"고래상어는 통제할 수 있는 관광 대상이 아닌 야생동물입니다. 고래상어의 미래는 건강한 바다와 방문객의 책임 있는 행동에 달려 있습니다.","Every visitor has a role to play. Keep a respectful distance, follow the crew's instructions, and never interfere with a whale shark's natural movement. A good memory should never come at the expense of marine life.":"방문객 모두가 해양 생물을 보호할 책임이 있습니다. 안전거리를 지키고 현장 스태프의 안내를 따라주세요. 소중한 추억이 해양 생물에게 피해를 주어서는 안 됩니다.","BEFORE YOU ENTER THE WATER":"입수 전 확인 사항","Safety & encounter":"안전하고 배려하는","guidelines.":"관람 수칙","These simple rules help keep you safe while reducing stress and disturbance to whale sharks and other marine life.":"아래 수칙은 방문객의 안전을 지키고 고래상어와 해양 생물의 스트레스를 줄이기 위한 안내입니다.","RESPONSIBLE BEHAVIOR":"책임 있는 관람","DO'S":"지켜주세요","WHAT TO AVOID":"주의할 행동","DON'TS":"하지 마세요","PLEASE READ BEFORE BOOKING":"예약 전 꼭 확인하세요","Important information":"중요 안내","Whale sharks are wild. Sightings are not guaranteed on every trip.":"고래상어는 야생동물이며 매 투어마다 관람이 보장되는 것은 아닙니다.","Tour operation may change due to weather, sea conditions, or local marine regulations.":"날씨와 해상 상황, 현지 해양 규정에 따라 투어 일정이 변경될 수 있습니다.","For your safety and the animals' welfare, follow all instructions from your guide and crew.":"방문객의 안전과 동물 보호를 위해 가이드와 현장 스태프의 안내를 따라주세요.","Guests participate at their own risk and are responsible for following the safety briefing.":"투어 참여자는 안전 안내를 숙지하고 이에 따라야 하며, 본인의 책임하에 활동에 참여합니다.","FAQ":"자주 묻는 질문","Good to know":"투어 전 알아두세요","before you go.":"출발 전 확인 사항","Quick answers about choosing your tour, getting ready, and enjoying a safe whale shark encounter in Bohol.":"투어 선택부터 준비 사항, 안전한 고래상어 관람까지 자주 묻는 질문을 정리했습니다.","Which whale shark tour should I choose?":"어떤 고래상어 투어를 선택하면 좋을까요?","What is included in each tour?":"각 투어에는 어떤 내용이 포함되나요?","Where do I meet the team?":"어디에서 미팅하나요?","What time does the tour start?":"투어는 몇 시에 시작하나요?","Can I touch or swim close to a whale shark?":"고래상어를 만지거나 가까이에서 수영해도 되나요?","Are whale shark sightings guaranteed?":"고래상어 관람이 보장되나요?","Is underwater photography included?":"수중 촬영이 포함되어 있나요?","What happens if the weather or sea conditions are poor?":"날씨나 해상 상황이 좋지 않으면 어떻게 되나요?","EXPLORE MORE OF BOHOL":"보홀 더 둘러보기","More ways to":"보홀을 더 특별하게","experience Bohol.":"즐기는 방법","Discover more of the island with BOHOLTRIP. Start with our top experiences, then explore even more tours around Bohol.":"보홀트립과 함께 섬 곳곳의 매력을 만나보세요. 인기 투어부터 다양한 보홀 액티비티까지 둘러볼 수 있습니다.","Balicasag Island Hopping":"발리카삭 호핑투어","Discover crystal-clear waters, vibrant reefs and sea turtles":"맑은 바다와 산호초, 바다거북을 만나보세요","EXPLORE TOUR ↗":"투어 둘러보기 ↗","Bohol Countryside Tour":"보홀 육상투어","Explore the Chocolate Hills, Loboc River and island highlights":"초콜릿힐과 로복강 등 보홀의 주요 명소를 둘러보세요","Bohol Firefly Tour":"보홀 반딧불 투어","Enjoy a magical evening surrounded by glowing fireflies":"반짝이는 반딧불과 함께 특별한 저녁을 즐겨보세요","MORE BOHOL TOURS ↗":"보홀 투어 더 보기 ↗","REFERENCES & GUIDANCE":"기관 및 규정 안내","REGULATORY":"관련 기관 및","& TOURISM REFERENCES":"규정 안내","Information and safety guidance aligned with relevant Philippine agencies and local associations.":"필리핀 관련 기관과 현지 협회의 안전·운영 가이드라인을 참고하여 안내합니다.","CUSTOMER INFORMATION":"고객 안내","Policies &":"이용 정책 및","Information.":"고객 정보","Important information about reservations, payments, cancellations, privacy and customer support.":"예약, 결제, 취소, 개인정보 및 고객 지원에 관한 중요한 안내입니다."},"zh-CN":{"BOHOL · PHILIPPINES":"薄荷岛 · 菲律宾","FIELD REPORT":"现场报告","Updated daily":"每日更新","Today's Field Video":"今日现场视频","Daily Update":"每日动态","Today's Field Report":"今日现场报告","SEA / WAVE":"海况 / 海浪","Wave conditions":"海浪情况","WEATHER":"天气","Morning conditions":"当地天气","VISIBILITY":"水下能见度","Water clarity":"水下清晰度","CROWD":"游客情况","Expected today":"今日预计人数","Field conditions are updated daily.":"现场情况每日更新。","VIEW PAST CONDITIONS":"查看往期海况","Browse previous daily reports, sea conditions and videos":"查看往期现场报告、海况和视频。","SECURE PAYMENTS":"安全支付","Processed by":"支付服务由","TOUR TYPES":"旅游套餐","Four simple ways to book your whale shark experience in Bohol.":"四种方式，轻松预订薄荷岛鲸鲨体验。","01 / BASIC":"01 / 基础套餐","Ticket Only":"仅门票","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"适合已有交通安排的游客，提供最基础的鲸鲨观赏门票。","FILIPINO":"菲律宾籍","FOREIGNER":"外国游客","VIEW DETAILS":"查看详情","02 / TRANSFER":"02 / 接送套餐","Pick-up & Drop-off":"接送服务","A smooth door-to-door option with pickup and drop-off arranged for you.":"包含集合地点往返接送，出行更加方便。","PICKUP":"接送","DROP-OFF":"送回","03 / PRIVATE":"03 / 私人包团","Private Tour":"私人包团","Keep the day entirely yours with a private setup built around your group.":"专属导游和车辆，为您的团队安排私人行程。","PRIVATE":"私人行程","FLEXIBLE":"专属安排","04 / COMBO":"04 / 组合套餐","Whale Shark + Napaling":"鲸鲨 + 纳帕林","Make it a full ocean day by pairing the whale shark experience with Napaling.":"一天体验鲸鲨观赏和纳帕林浮潜的私人组合行程。","2 EXPERIENCES":"两项体验","FULL DAY":"一日行程","FIND YOUR PERFECT TOUR":"选择适合您的行程","Compare Our Tour Packages.":"比较旅游套餐","See what is included in each experience and choose the one that suits your trip.":"比较各套餐包含的服务，选择适合您旅行计划的体验。","WHAT'S INCLUDED":"费用包含项目","GREAT VALUE":"超值选择","VIP":"私人专属","Whale shark admission ticket":"鲸鲨观赏门票","Required entrance / tour fees":"必要门票及相关费用","Transportation":"交通","Not included":"不包含","Round-trip from meeting point":"集合地点往返接送","Hotel pick-up & drop-off":"酒店接送","Guide service":"导游服务","Local guide":"当地导游","Snorkeling equipment":"浮潜装备","Mask & life jacket":"面镜及救生衣","Fins, mask & life jacket":"脚蹼、面镜及救生衣","Underwater photography":"水下摄影","Light snacks":"简单点心","Snorkeling at Napaling Reef":"纳帕林浮潜","Join-in tour":"拼团行程","Choose your tour":"选择套餐","THE EXPERIENCE":"鲸鲨体验","OUR OCEAN, OUR RESPONSIBILITY":"海洋由我们共同守护","Protect the giants.":"守护海洋巨人。","Preserve the blue.":"保护蔚蓝海洋。","BEFORE YOU ENTER THE WATER":"下水前须知","Safety & encounter":"安全观赏","guidelines.":"指南","RESPONSIBLE BEHAVIOR":"文明观赏","DO'S":"请遵守","WHAT TO AVOID":"请避免","DON'TS":"禁止事项","PLEASE READ BEFORE BOOKING":"预订前请阅读","Important information":"重要信息","FAQ":"常见问题","Good to know":"出行须知","before you go.":"出发前请了解","EXPLORE MORE OF BOHOL":"探索更多薄荷岛","More ways to":"更多方式","experience Bohol.":"体验薄荷岛之美","Balicasag Island Hopping":"巴里卡萨岛跳岛游","Bohol Countryside Tour":"薄荷岛陆地观光","Bohol Firefly Tour":"薄荷岛萤火虫之旅","REFERENCES & GUIDANCE":"相关机构与规定","REGULATORY":"相关机构及","& TOURISM REFERENCES":"旅游参考资料","Information and safety guidance aligned with relevant Philippine agencies and local associations.":"信息与安全指引参考菲律宾相关机构及当地协会的规范。","CUSTOMER INFORMATION":"客户信息","Policies &":"政策与","Information.":"信息"},"ja":{"BOHOL · PHILIPPINES":"ボホール · フィリピン","FIELD REPORT":"現地レポート","Updated daily":"毎日更新","Today's Field Video":"本日の現地動画","Daily Update":"デイリー更新","Today's Field Report":"本日の現地レポート","SEA / WAVE":"海況 / 波","Wave conditions":"波の状態","WEATHER":"天気","Morning conditions":"現地の天気","VISIBILITY":"水中の透明度","Water clarity":"水中の見通し","CROWD":"混雑状況","Expected today":"本日の予想","Field conditions are updated daily.":"現地の状況は毎日更新しています。","VIEW PAST CONDITIONS":"過去の状況を見る","Browse previous daily reports, sea conditions and videos":"過去の現地レポート、海況、動画をご覧いただけます。","SECURE PAYMENTS":"安全なお支払い","Processed by":"決済処理：","TOUR TYPES":"ツアープラン","Four simple ways to book your whale shark experience in Bohol.":"ボホールのジンベエザメ体験を楽しむ4つのプランをご紹介します。","01 / BASIC":"01 / ベーシック","Ticket Only":"入場券のみ","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"移動手段をご自身で手配される方におすすめの、入場券のみのシンプルなプランです。","FILIPINO":"フィリピン国籍","FOREIGNER":"外国籍","VIEW DETAILS":"詳細を見る","02 / TRANSFER":"02 / 送迎付き","Pick-up & Drop-off":"送迎付き","A smooth door-to-door option with pickup and drop-off arranged for you.":"集合場所までの往復送迎が含まれた便利な混乗ツアーです。","PICKUP":"お迎え","DROP-OFF":"お送り","03 / PRIVATE":"03 / プライベート","Private Tour":"貸切ツアー","Keep the day entirely yours with a private setup built around your group.":"専属ガイドと専用車で、ご自身のグループだけで楽しめるプランです。","PRIVATE":"貸切","FLEXIBLE":"グループ専用","04 / COMBO":"04 / コンボ","Whale Shark + Napaling":"ジンベエザメ + ナパリン","Make it a full ocean day by pairing the whale shark experience with Napaling.":"ジンベエザメ観賞とナパリンでのシュノーケリングを一日で楽しむ貸切プランです。","2 EXPERIENCES":"2つの体験","FULL DAY":"1日プラン","FIND YOUR PERFECT TOUR":"ぴったりのプランを見つける","Compare Our Tour Packages.":"ツアープランを比較","See what is included in each experience and choose the one that suits your trip.":"各プランの内容を比較して、ご旅行に合った体験をお選びください。","WHAT'S INCLUDED":"含まれるサービス","GREAT VALUE":"お得なプラン","VIP":"プライベート","Whale shark admission ticket":"ジンベエザメ観賞チケット","Required entrance / tour fees":"必要な入場料・ツアー関連費用","Transportation":"送迎","Not included":"含まれません","Round-trip from meeting point":"集合場所からの往復送迎","Hotel pick-up & drop-off":"ホテル送迎","Guide service":"ガイドサービス","Local guide":"現地ガイド","Snorkeling equipment":"シュノーケリング器材","Mask & life jacket":"マスク・ライフジャケット","Fins, mask & life jacket":"フィン・マスク・ライフジャケット","Underwater photography":"水中撮影","Light snacks":"軽食","Snorkeling at Napaling Reef":"ナパリンでのシュノーケリング","Join-in tour":"混乗ツアー","Choose your tour":"プランを選択","THE EXPERIENCE":"ジンベエザメについて","OUR OCEAN, OUR RESPONSIBILITY":"海を守るのは私たちの責任","Protect the giants.":"大きな海の仲間を守ろう。","Preserve the blue.":"青い海を未来へ。","BEFORE YOU ENTER THE WATER":"入水前のご案内","Safety & encounter":"安全で思いやりのある","guidelines.":"観賞ルール","RESPONSIBLE BEHAVIOR":"責任ある行動","DO'S":"守ること","WHAT TO AVOID":"避けること","DON'TS":"禁止事項","PLEASE READ BEFORE BOOKING":"ご予約前にお読みください","Important information":"重要なお知らせ","FAQ":"よくある質問","Good to know":"出発前に知っておきたいこと","before you go.":"ご確認ください","EXPLORE MORE OF BOHOL":"ボホールをもっと楽しむ","More ways to":"もっと多くの方法で","experience Bohol.":"ボホールを体験しよう","Balicasag Island Hopping":"バリカサグ島ホッピング","Bohol Countryside Tour":"ボホール島内観光","Bohol Firefly Tour":"ボホールのホタルツアー","REFERENCES & GUIDANCE":"関係機関・規制のご案内","REGULATORY":"規制・観光","& TOURISM REFERENCES":"参考情報","Information and safety guidance aligned with relevant Philippine agencies and local associations.":"フィリピンの関連機関および現地団体の安全・運営ガイドラインを参考にご案内しています。","CUSTOMER INFORMATION":"お客様向け情報","Policies &":"各種ポリシーと","Information.":"ご案内"}};
  var langTable=extendedLabels[code]||{};
  var extendedWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var extendedNode;
  while((extendedNode=extendedWalker.nextNode())){
   var extendedKey=extendedNode.nodeValue.trim();
   if(langTable[extendedKey]){
    var extendedParent=extendedNode.parentElement;
    if(extendedParent)extendedParent.setAttribute('translate','no');
    extendedNode.nodeValue=extendedNode.nodeValue.replace(extendedKey,langTable[extendedKey]);
   }
  }


  var pageLabels={"ko":{"Book Your Whale Shark Tour":"고래상어 투어 예약","BOOK YOUR OCEAN EXPERIENCE":"고래상어 투어 예약하기","Choose your tour, rate category and complete your reservation.":"투어 상품과 요금을 선택하고 예약을 진행해 주세요.","01 · TOUR DETAILS":"01 · 투어 정보","Select Tour *":"투어 상품 선택 *","Choose your tour":"투어를 선택하세요","Tour Date *":"투어 날짜 *","Number of Guests *":"예약 인원 *","Guest Category * (Required)":"요금 구분 * (필수)","Philippine rate":"필리핀 국적 요금","International guest rate":"외국인 요금","Price per person":"1인 요금","Choose tour and rate category":"투어와 요금 구분을 선택해 주세요","02 · YOUR INFORMATION":"02 · 예약자 정보","Lead Guest Full Name (English) *":"대표 예약자 영문 성명 *","Hotel *":"숙소명 *","Preferred Contact Method *":"연락받을 방법 *","KakaoTalk ID *":"카카오톡 ID *","(Optional)":"(선택 사항)","Special Requests":"요청 사항","03 · BOOKING SUMMARY":"03 · 예약 요약","Tour":"투어","Date":"날짜","Rate":"요금 구분","Guests":"인원","Price / person":"1인 요금","TOTAL":"총 결제 금액","NOTICE":"안내 사항","All prices are per person. No reservation is created until PayMongo confirms successful payment. Please check your selected rate and guest count.":"모든 금액은 1인 기준입니다. PayMongo 결제가 완료되어야 예약이 확정됩니다. 선택한 요금 구분과 인원을 확인해 주세요.","CONTINUE TO SECURE PAYMENT →":"안전하게 결제하기 →","Leave your booking?":"예약을 종료하시겠어요?","Your booking details have not been submitted yet. If you leave this page, the information you entered may be lost. Would you like to continue booking?":"아직 예약 정보가 제출되지 않았습니다. 페이지를 나가면 입력한 내용이 사라질 수 있습니다. 예약을 계속하시겠어요?","Continue Booking":"예약 계속하기","Leave Page":"페이지 나가기","WHALE SHARK":"고래상어","TICKET ONLY":"입장권만","Get your whale shark watching ticket in advance. A simple, budget-friendly option for guests who prefer to arrange their own transportation and equipment.":"고래상어 관람 입장권을 미리 예약하세요. 교통편과 장비를 직접 준비하시는 분께 적합한 실속형 상품입니다.","YOUR TOUR AT A GLANCE":"투어 한눈에 보기","Just the ticket.":"입장권만 간편하게","Plan the rest your way.":"나머지 일정은 자유롭게 계획하세요.","PER PERSON · PHP":"1인 기준 · PHP","✓ INCLUDED":"✓ 포함 사항","NOT INCLUDED":"불포함 사항","Whale shark watching ticket":"고래상어 관람 입장권","Transportation to and from the whale shark site":"고래상어 관람 장소 왕복 교통편","Tour guide":"투어 가이드","Snorkeling equipment":"스노클링 장비","IS THIS OPTION RIGHT FOR YOU?":"이런 분께 추천해요","Recommended for":"추천 대상","Ticket Only is best suited to independent travelers who are comfortable arranging the essentials on their own.":"교통편과 필요한 준비물을 직접 챙길 수 있는 자유여행객에게 적합한 상품입니다.","SIMPLE 4-STEP PROCESS":"간단한 4단계 이용 방법","How it works":"이용 방법","Purchase your ticket first, then present it at the whale shark site.":"먼저 입장권을 구매한 뒤 고래상어 관람 장소에서 제시해 주세요.","PLEASE NOTE":"안내 사항","GOOD TO KNOW":"자주 확인하는 안내","Frequently asked questions":"자주 묻는 질문","READY TO GO?":"예약할 준비가 되셨나요?","Get your Ticket Only option.":"입장권 상품 예약하기","Send us your preferred date and number of guests. Our team can help you with the ticket inquiry.":"희망 날짜와 인원을 알려주시면 입장권 예약을 도와드리겠습니다.","ASK ABOUT TICKET ONLY ↗":"입장권 문의하기 ↗","← Back to all tour options":"← 전체 투어 상품 보기","Enjoy a convenient join-in whale shark tour with round-trip transfers from our Panglao area meeting point, a local guide and basic snorkeling gear.":"팡라오 지역 미팅 포인트에서 출발하는 왕복 이동과 현지 가이드, 기본 스노클링 장비가 포함된 조인 투어입니다.","A smoother way":"더 편리하게","to meet the gentle giants.":"고래상어를 만나보세요.","Environmental fees and required tour-related fees":"환경세 및 필수 투어 관련 비용","Round-trip transfer to and from the whale shark site":"고래상어 관람 장소 왕복 이동","Life jacket and snorkeling mask":"구명조끼 및 스노클링 마스크","Meeting and drop-off at the Panglao area meeting point":"팡라오 지역 미팅 포인트에서 미팅 및 드롭","IMPORTANT – PLEASE BE ON TIME":"중요 안내 – 미팅 시간 엄수","This is a join-in tour. Please arrive at the Panglao area meeting point on time according to the meeting time shown on your voucher. Late arrival may result in missing the group departure. No-shows are non-refundable. Underwater photography is not included and may be arranged separately if available.":"본 상품은 조인 투어입니다. 바우처에 안내된 시간에 맞춰 팡라오 지역 미팅 포인트에 도착해 주세요. 늦게 도착하면 단체 출발에 합류하지 못할 수 있으며, 노쇼는 환불되지 않습니다. 수중 촬영은 포함되어 있지 않으며 현장 상황에 따라 별도 문의할 수 있습니다.","Enjoy a more personal whale shark experience with your own private guide, hotel pick-up and drop-off, snorkeling equipment and underwater photos.":"전담 가이드와 호텔 픽업·드롭, 스노클링 장비 및 수중 촬영이 포함된 우리 일행만의 단독 고래상어 투어입니다.","Your group. Your guide.":"우리 일행만을 위한 전담 가이드","Your private ocean experience.":"우리 일행만의 프라이빗 바다 여행","Private guide dedicated to your group":"우리 일행 전담 프라이빗 가이드","Fins, snorkeling mask and life jacket":"오리발, 스노클링 마스크 및 구명조끼","PRIVATE TOUR – PICK-UP DETAILS":"단독 투어 – 픽업 안내","Enjoy a private ocean day combining whale shark watching with a snorkeling stop at Napaling point. Your own private guide, hotel transfers and snorkeling gear are arranged for your group.":"고래상어 관람과 나팔링 스노클링을 하루에 즐기는 프라이빗 콤보 투어입니다. 전담 가이드와 호텔 픽업, 스노클링 장비가 준비됩니다.","Two ocean experiences.":"두 가지 바다 체험","One private day.":"하루에 즐기는 단독 일정","Snorkeling experience at Napaling point":"나팔링 포인트 스노클링","PRIVATE COMBO – TOUR DETAILS":"프라이빗 콤보 – 투어 안내","Today's Whaleshark":"오늘의 고래상어","Condition History":"현장 기록","DAILY FIELD JOURNAL · BOHOL":"보홀 데일리 현장 일지","A daily snapshot of sea conditions, weather, underwater visibility and visitor activity in Bohol.":"보홀의 바다 상태, 날씨, 수중 시야 및 방문객 현황을 매일 전해드립니다.","REPORT DATE":"리포트 날짜","Loading date...":"날짜 불러오는 중...","TODAY'S REPORT":"오늘의 리포트","Checking latest update":"최신 업데이트 확인 중","Sea surface condition":"해수면 상태","Local weather":"현지 날씨","Underwater clarity":"수중 시야","Visitor level":"방문객 혼잡도","FIELD NOTE":"현장 메모","Daily information, updated from the field.":"현장에서 전해드리는 일일 정보입니다.","Today's field conditions will appear here after the report is published.":"오늘의 현장 리포트가 게시되면 이곳에서 확인할 수 있습니다.","Today's video has not been uploaded yet.":"오늘의 영상은 아직 업로드되지 않았습니다.","TODAY'S VIDEO":"오늘의 영상","See today's":"오늘의 바다를","ocean moments.":"영상으로 만나보세요.","Watch the latest footage uploaded directly from the field. Video updates are added by our team as the day unfolds.":"현장에서 촬영한 최신 영상을 확인해 보세요. 영상은 현장 상황에 따라 순차적으로 업데이트됩니다.","VIEW CONDITION HISTORY ↗":"지난 현장 기록 보기 ↗","Thank You!":"예약 요청이 접수되었습니다!","Your checkout has returned to our website. We are checking your payment status. The booking is not confirmed until payment is marked as paid.":"결제 페이지에서 사이트로 돌아오셨습니다. 결제 상태를 확인하고 있습니다. 결제 완료로 표시되기 전까지 예약은 확정되지 않습니다.","Loading booking reference…":"예약 번호 확인 중…","Please contact our team if you need help.":"도움이 필요하시면 고객센터로 문의해 주세요.","CONTACT OUR TEAM":"고객센터 문의"},"zh-CN":{"BOOK YOUR OCEAN EXPERIENCE":"预订您的鲸鲨体验","Choose your tour, rate category and complete your reservation.":"选择旅游套餐和游客类别，完成预订。","01 · TOUR DETAILS":"01 · 行程信息","Select Tour *":"选择套餐 *","Tour Date *":"游览日期 *","Number of Guests *":"游客人数 *","Guest Category * (Required)":"游客类别 *（必选）","Philippine rate":"菲律宾籍价格","International guest rate":"国际游客价格","Price per person":"每人价格","02 · YOUR INFORMATION":"02 · 预订人信息","Lead Guest Full Name (English) *":"主要预订人英文姓名 *","Hotel *":"酒店名称 *","Preferred Contact Method *":"首选联系方式 *","Special Requests":"特殊要求","03 · BOOKING SUMMARY":"03 · 预订摘要","TOTAL":"总金额","NOTICE":"注意事项","All prices are per person. No reservation is created until PayMongo confirms successful payment. Please check your selected rate and guest count.":"所有价格均为每人价格。PayMongo确认付款成功后，预订才会成立。请确认游客类别和人数。","CONTINUE TO SECURE PAYMENT →":"前往安全支付 →","Leave your booking?":"要离开预订页面吗？","Continue Booking":"继续预订","Leave Page":"离开页面","WHALE SHARK":"鲸鲨","TICKET ONLY":"仅门票","YOUR TOUR AT A GLANCE":"行程一览","✓ INCLUDED":"✓ 费用包含","NOT INCLUDED":"不包含项目","IS THIS OPTION RIGHT FOR YOU?":"适合这样的您","Recommended for":"推荐人群","SIMPLE 4-STEP PROCESS":"简单四步流程","How it works":"预订流程","PLEASE NOTE":"请注意","GOOD TO KNOW":"实用信息","Frequently asked questions":"常见问题","READY TO GO?":"准备好出发了吗？","← Back to all tour options":"← 返回全部套餐","IMPORTANT – PLEASE BE ON TIME":"重要提示 – 请准时到达","Today's Whaleshark":"今日鲸鲨动态","Condition History":"海况记录","DAILY FIELD JOURNAL · BOHOL":"薄荷岛每日现场日志","REPORT DATE":"报告日期","TODAY'S REPORT":"今日报告","FIELD NOTE":"现场备注","TODAY'S VIDEO":"今日视频","Thank You!":"感谢您！","CONTACT OUR TEAM":"联系我们"},"ja":{"BOOK YOUR OCEAN EXPERIENCE":"海の体験を予約する","Choose your tour, rate category and complete your reservation.":"ツアープランと料金区分を選択してご予約ください。","01 · TOUR DETAILS":"01 · ツアー情報","Select Tour *":"ツアープランを選択 *","Tour Date *":"ツアー日 *","Number of Guests *":"参加人数 *","Guest Category * (Required)":"料金区分 *（必須）","Philippine rate":"フィリピン国籍料金","International guest rate":"外国籍料金","Price per person":"お一人様料金","02 · YOUR INFORMATION":"02 · お客様情報","Lead Guest Full Name (English) *":"代表者氏名（ローマ字） *","Hotel *":"ホテル名 *","Preferred Contact Method *":"連絡方法 *","Special Requests":"ご要望・特記事項","03 · BOOKING SUMMARY":"03 · ご予約内容","TOTAL":"合計金額","NOTICE":"ご案内","All prices are per person. No reservation is created until PayMongo confirms successful payment. Please check your selected rate and guest count.":"料金はすべてお一人様分です。PayMongoでのお支払い完了後に予約が確定します。料金区分と人数をご確認ください。","CONTINUE TO SECURE PAYMENT →":"安全な決済へ進む →","Leave your booking?":"予約ページを離れますか？","Continue Booking":"予約を続ける","Leave Page":"ページを離れる","WHALE SHARK":"ジンベエザメ","TICKET ONLY":"入場券のみ","YOUR TOUR AT A GLANCE":"ツアーの概要","✓ INCLUDED":"✓ 含まれるもの","NOT INCLUDED":"含まれないもの","IS THIS OPTION RIGHT FOR YOU?":"こんな方におすすめ","Recommended for":"おすすめの方","SIMPLE 4-STEP PROCESS":"簡単4ステップ","How it works":"ご利用の流れ","PLEASE NOTE":"ご案内","GOOD TO KNOW":"ご利用前の確認事項","Frequently asked questions":"よくある質問","READY TO GO?":"ご予約の準備はできましたか？","← Back to all tour options":"← すべてのツアープランに戻る","IMPORTANT – PLEASE BE ON TIME":"重要 – 集合時間を厳守してください","Today's Whaleshark":"本日のジンベエザメ","Condition History":"現地状況の履歴","DAILY FIELD JOURNAL · BOHOL":"ボホール現地デイリーレポート","REPORT DATE":"レポート日","TODAY'S REPORT":"本日のレポート","FIELD NOTE":"現地メモ","TODAY'S VIDEO":"本日の動画","Thank You!":"ありがとうございます！","CONTACT OUR TEAM":"お問い合わせ"}};
  var pageTable=pageLabels[code]||{};
  var pageWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var pageNode;
  while((pageNode=pageWalker.nextNode())){
   var pageKey=pageNode.nodeValue.trim();
   if(pageTable[pageKey]){
    var pageParent=pageNode.parentElement;
    if(pageParent)pageParent.setAttribute('translate','no');
    pageNode.nodeValue=pageNode.nodeValue.replace(pageKey,pageTable[pageKey]);
   }
  }

  /* Full-sentence translations for FAQ and tour detail pages. */
  var tourPageLabels={"ko":{"Which whale shark tour should I choose?":"어떤 고래상어 투어를 선택하면 좋을까요?","Choose Ticket Only if you will arrange your own transportation and guide. Pick-up & Drop-off is a join-in option with round-trip transfer from the Panglao area meeting point. Private Tour includes hotel pick-up and drop-off with a dedicated guide, snorkeling equipment, underwater photography and light snacks. The Whale Shark + Napaling option includes the private tour features plus snorkeling at Napaling point.":"교통편과 가이드를 직접 준비하실 수 있다면 입장권만 상품을 선택해 주세요. 픽업 & 드롭 상품은 팡라오 지역 미팅 포인트에서 출발하는 조인 투어입니다. 단독 투어에는 호텔 픽업·드롭, 전담 가이드, 스노클링 장비, 수중 촬영과 간단한 간식이 포함됩니다. 고래상어 + 나팔링 상품은 단독 투어 구성에 나팔링 스노클링이 추가된 일정입니다.","What is included in each tour?":"각 투어에는 무엇이 포함되나요?","Inclusions differ by package. Please check the tour comparison table and the individual tour page before booking. Ticket Only covers the whale shark admission ticket; transport, guide service and equipment are not included in that option.":"포함 사항은 상품마다 다릅니다. 예약 전 투어 비교표와 각 상품 상세 페이지를 확인해 주세요. 입장권만 상품에는 고래상어 관람 입장권만 포함되며, 교통편과 가이드, 장비는 제공되지 않습니다.","Where do I meet the team?":"어디에서 미팅하나요?","For the join-in Pick-up & Drop-off tour, the meeting and drop-off point is our Panglao area meeting point. For Private Tour and Whale Shark + Napaling, hotel pick-up is arranged in advance. Ticket Only guests make their own way to the whale shark site.":"픽업 & 드롭 조인 투어는 팡라오 지역 미팅 포인트에서 미팅하고 같은 장소에서 해산합니다. 단독 투어와 고래상어 + 나팔링 상품은 사전에 안내한 호텔 픽업 장소에서 출발합니다. 입장권만 상품은 고래상어 관람 장소까지 직접 이동해 주셔야 합니다.","What time does the tour start?":"투어는 몇 시에 시작하나요?","Whale shark activities generally take place early in the morning. Your exact meeting or hotel pick-up time will be confirmed with your booking details, as it can vary by tour and operating conditions.":"고래상어 투어는 일반적으로 이른 아침에 진행됩니다. 정확한 미팅 또는 호텔 픽업 시간은 상품과 현지 운영 상황에 따라 달라질 수 있으며, 예약 확정 시 안내해 드립니다.","Can I touch or swim close to a whale shark?":"고래상어를 만지거나 가까이에서 수영해도 되나요?","No. Never touch, chase, ride or block a whale shark. Keep at least 5 metres from its head and 6 metres from its sides and tail, and always follow the local guide and crew instructions. The encounter should be calm and respectful.":"아니요. 고래상어를 만지거나 쫓아가고, 올라타거나 이동을 막아서는 안 됩니다. 머리와는 최소 5m, 몸통 옆면 및 꼬리와는 최소 6m 거리를 유지하고 현지 가이드와 스태프의 안내를 따라주세요. 차분하고 배려하는 관람이 중요합니다.","Are whale shark sightings guaranteed?":"고래상어를 반드시 볼 수 있나요?","No. Whale sharks are wild animals, and sightings cannot be guaranteed. Their presence depends on natural conditions, so please understand that this is a wildlife encounter rather than a guaranteed animal show.":"아니요. 고래상어는 야생동물이므로 관람을 보장할 수 없습니다. 출현 여부는 자연환경에 따라 달라지며, 정해진 공연이 아닌 야생동물과의 만남이라는 점을 이해해 주세요.","Is underwater photography included?":"수중 촬영이 포함되어 있나요?","Underwater photography is included in the Private Tour and Whale Shark + Napaling packages. It is not included in Ticket Only or Pick-up & Drop-off.":"수중 촬영은 단독 투어와 고래상어 + 나팔링 상품에 포함됩니다. 입장권만 상품과 픽업 & 드롭 상품에는 포함되지 않습니다.","What happens if the weather or sea conditions are poor?":"날씨나 바다 상황이 좋지 않으면 어떻게 되나요?","Guest safety and marine protection come first. Tours may be delayed, adjusted, postponed or cancelled depending on local weather, sea conditions and official guidance. Our team will communicate any changes to affected guests.":"고객의 안전과 해양 환경 보호를 최우선으로 합니다. 현지 날씨와 해상 상황, 관계 기관의 안내에 따라 투어가 지연·변경·연기 또는 취소될 수 있습니다. 일정에 변동이 생기면 해당 고객에게 안내해 드립니다.","Does Ticket Only include transportation?":"입장권만 상품에 교통편이 포함되나요?","No. Guests arrange their own transportation to and from the whale shark site.":"아니요. 고래상어 관람 장소까지의 왕복 교통편은 직접 준비해 주셔야 합니다.","Is a guide included?":"가이드가 포함되어 있나요?","No. A tour guide is not included in the Ticket Only option.":"아니요. 입장권만 상품에는 투어 가이드가 포함되어 있지 않습니다.","Is snorkeling equipment provided?":"스노클링 장비가 제공되나요?","No. Snorkeling equipment is not included. Please bring your own equipment if you need it.":"아니요. 스노클링 장비는 포함되어 있지 않습니다. 필요하신 경우 개인 장비를 준비해 주세요.","What do I need to do at the whale shark site?":"고래상어 관람 장소에서는 어떻게 해야 하나요?","Present the ticket you received after purchase at the whale shark site before entering. Follow the instructions of the on-site staff.":"입장 전 관람 장소에서 구매 후 받은 티켓을 제시해 주세요. 현장 스태프의 안내에 따라 입장해 주시면 됩니다.","Where is the meeting point?":"미팅 장소는 어디인가요?","Meet the team at the Panglao area meeting point. Your booking voucher will contain the meeting time and relevant details.":"팡라오 지역 미팅 포인트에서 미팅합니다. 정확한 미팅 시간과 세부 내용은 예약 바우처에서 확인해 주세요.","Is transportation included?":"교통편이 포함되어 있나요?","Yes. Round-trip transfer to and from the whale shark site is included for this join-in tour.":"네. 조인 투어에는 고래상어 관람 장소까지의 왕복 이동이 포함되어 있습니다.","What equipment is provided?":"어떤 장비가 제공되나요?","A life jacket and snorkeling mask are included. Underwater photography is not included.":"구명조끼와 스노클링 마스크가 제공됩니다. 수중 촬영은 포함되어 있지 않습니다.","What happens if I arrive late or miss the departure?":"늦게 도착하거나 출발 시간을 놓치면 어떻게 되나요?","Please be punctual. The tour operates as a shared group departure, and no-shows are non-refundable.":"정해진 시간에 맞춰 도착해 주세요. 다른 고객과 함께 출발하는 조인 투어이며, 노쇼는 환불되지 않습니다.","Is this a private tour?":"단독 투어인가요?","No. This is a join-in tour with other guests.":"아니요. 다른 고객들과 함께 이용하는 조인 투어입니다.","Yes. Your group will have a dedicated private guide. The whale shark watching site itself operates according to local site rules.":"네. 예약하신 일행만을 위한 전담 가이드가 배정됩니다. 단, 고래상어 관람 장소의 운영과 입장 절차는 현지 규정을 따릅니다.","Yes. Please share your accommodation name and location when booking so our team can confirm the pick-up details.":"네. 예약 시 숙소 이름과 위치를 알려주시면 픽업 장소와 시간을 사전에 확인해 드립니다.","Fins, a snorkeling mask and a life jacket are included.":"오리발, 스노클링 마스크와 구명조끼가 포함됩니다.","Yes. Underwater photography is included in this private tour.":"네. 단독 투어에는 수중 촬영이 포함되어 있습니다.","Yes. The admission ticket and mandatory entrance fees and required tour-related charges are included.":"네. 관람 입장권과 필수 입장료 및 투어 관련 비용이 포함되어 있습니다.","Yes. Your group will have a dedicated private guide for the private combo itinerary. The whale shark watching site and Napaling point operate according to local rules and conditions.":"네. 일행 전용 가이드와 함께 진행하는 단독 콤보 투어입니다. 고래상어 관람 장소와 나팔링 포인트는 현지 운영 규정과 상황에 따라 진행됩니다.","Yes. Underwater photography is included for the whale shark experience.":"네. 고래상어 관람 중 수중 촬영이 포함되어 있습니다.","Yes. The whale shark admission ticket and mandatory entrance fees and required tour-related charges are included. Napaling snorkeling is also part of the combo itinerary.":"네. 고래상어 관람 입장권과 필수 입장료 및 투어 관련 비용이 포함되며, 나팔링 스노클링도 일정에 포함됩니다.","Get your whale shark watching ticket in advance. A simple, budget-friendly option for guests who prefer to arrange their own transportation and equipment.":"고래상어 관람 입장권을 미리 예약할 수 있는 상품입니다. 교통편과 장비를 직접 준비하시는 분께 추천합니다.","Purchase your ticket first, then present it at the whale shark site.":"먼저 입장권을 구매한 뒤 고래상어 관람 장소에서 제시해 주세요.","This option includes the whale shark watching ticket only. Transportation, guide service and snorkeling equipment are not included. Please check your ticket details and the latest operating information before your visit.":"이 상품에는 고래상어 관람 입장권만 포함됩니다. 교통편과 가이드, 스노클링 장비는 제공되지 않습니다. 방문 전 티켓 정보와 최신 운영 안내를 확인해 주세요.","Enjoy a convenient join-in whale shark tour with round-trip transfers from our Panglao area meeting point, a local guide and basic snorkeling gear.":"팡라오 지역 미팅 포인트에서 출발하는 조인 투어입니다. 왕복 이동과 현지 가이드, 기본 스노클링 장비가 포함됩니다.","This is a join-in tour. Please arrive at the Panglao area meeting point on time according to the meeting time shown on your voucher. Late arrival may result in missing the group departure. No-shows are non-refundable. Underwater photography is not included and may be arranged separately if available.":"본 상품은 조인 투어입니다. 바우처에 안내된 시간에 맞춰 팡라오 지역 미팅 포인트에 도착해 주세요. 늦게 도착하면 단체 출발에 합류하지 못할 수 있으며, 노쇼는 환불되지 않습니다. 수중 촬영은 포함되어 있지 않으며, 가능 여부에 따라 별도로 문의하실 수 있습니다.","Enjoy a more personal whale shark experience with your own private guide, hotel pick-up and drop-off, snorkeling equipment and underwater photos.":"전담 가이드와 호텔 픽업·드롭, 스노클링 장비와 수중 촬영이 포함된 단독 고래상어 투어입니다.","Your private tour starts with a hotel pick-up arranged with our team.":"호텔 픽업으로 단독 투어를 시작합니다. 픽업 장소와 시간은 사전에 안내해 드립니다.","Please provide your hotel or accommodation name when booking. Our team will confirm the pick-up location and time with you in advance. The tour includes a private guide for your group; whale shark site operations and entry procedures remain subject to local rules and conditions.":"예약 시 호텔 또는 숙소 이름을 알려주세요. 픽업 장소와 시간은 사전에 확인해 드립니다. 일행 전용 가이드가 포함되며, 고래상어 관람 장소의 운영과 입장 절차는 현지 규정 및 상황에 따라 진행됩니다.","Enjoy a private ocean day combining whale shark watching with a snorkeling stop at Napaling point. Your own private guide, hotel transfers and snorkeling gear are arranged for your group.":"고래상어 관람과 나팔링 스노클링을 하루에 즐기는 단독 콤보 투어입니다. 일행 전용 가이드와 호텔 픽업·드롭, 스노클링 장비가 포함됩니다.","Please provide your hotel or accommodation name when booking. Our team will confirm your pick-up details in advance. The itinerary includes whale shark watching followed by snorkeling at Napaling point. Activities at both locations remain subject to local operating rules and sea and weather conditions.":"예약 시 호텔 또는 숙소 이름을 알려주시면 픽업 정보를 사전에 확인해 드립니다. 고래상어 관람 후 나팔링 포인트에서 스노클링을 진행하며, 두 장소의 활동은 현지 운영 규정과 날씨 및 해상 상황에 따라 변경될 수 있습니다."},"zh-CN":{"Which whale shark tour should I choose?":"我应该选择哪种鲸鲨行程？","Where do I meet the team?":"在哪里集合？","What time does the tour start?":"行程几点开始？","Can I touch or swim close to a whale shark?":"可以触摸鲸鲨或靠近它游泳吗？","Are whale shark sightings guaranteed?":"一定能看到鲸鲨吗？","Is underwater photography included?":"包含水下摄影吗？","What happens if the weather or sea conditions are poor?":"如果天气或海况不佳怎么办？","Does Ticket Only include transportation?":"仅门票套餐包含交通吗？","Is a guide included?":"包含导游吗？","Is snorkeling equipment provided?":"提供浮潜装备吗？","Where is the meeting point?":"集合地点在哪里？","Is transportation included?":"包含交通吗？","What equipment is provided?":"提供哪些装备？","Is this a private tour?":"这是私人包团吗？","Frequently asked questions":"常见问题","Recommended for":"适合人群","How it works":"行程流程","READY TO GO?":"准备好出发了吗？","← Back to all tour options":"← 返回所有行程"},"ja":{"Which whale shark tour should I choose?":"どのジンベエザメツアーを選べばよいですか？","Where do I meet the team?":"集合場所はどこですか？","What time does the tour start?":"ツアーは何時に始まりますか？","Can I touch or swim close to a whale shark?":"ジンベエザメに触れたり、近くで泳いだりできますか？","Are whale shark sightings guaranteed?":"ジンベエザメに必ず会えますか？","Is underwater photography included?":"水中撮影は含まれていますか？","What happens if the weather or sea conditions are poor?":"天候や海況が悪い場合はどうなりますか？","Does Ticket Only include transportation?":"チケットのみのプランに送迎は含まれますか？","Is a guide included?":"ガイドは含まれていますか？","Is snorkeling equipment provided?":"シュノーケリング器材は用意されていますか？","Where is the meeting point?":"集合場所はどこですか？","Is transportation included?":"送迎は含まれていますか？","What equipment is provided?":"どのような器材が含まれていますか？","Is this a private tour?":"プライベートツアーですか？","Frequently asked questions":"よくある質問","Recommended for":"おすすめの方","How it works":"ご利用の流れ","READY TO GO?":"出発の準備はできましたか？","← Back to all tour options":"← すべてのツアーに戻る"}};
  var tourPageTable=tourPageLabels[code]||{};
  var tourPageWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var tourPageNode;
  while((tourPageNode=tourPageWalker.nextNode())){
   var tourPageKey=tourPageNode.nodeValue.trim();
   if(tourPageTable[tourPageKey]){
    var tourPageParent=tourPageNode.parentElement;
    if(tourPageParent)tourPageParent.setAttribute('translate','no');
    tourPageNode.nodeValue=tourPageNode.nodeValue.replace(tourPageKey,tourPageTable[tourPageKey]);
   }
  }

  var selected=copy[code];
  if(selected&&heroTitle&&heroSub){
   heroTitle.setAttribute('translate','no');
   heroSub.setAttribute('translate','no');
   heroTitle.innerHTML=selected.title;
   heroSub.textContent=selected.sub;
  }
 }

 function mountSelector(){
  if(document.getElementById('bw-google-translate'))return;
  var host=document.createElement('div');
  host.id='bw-google-translate';
  host.className='bw-google-translate-host';
  host.setAttribute('aria-hidden','true');
  document.body.appendChild(host);
  var wrap=document.createElement('div');
  wrap.className='bw-language-switcher notranslate';
  wrap.setAttribute('translate','no');
  var current=readLanguage();
  var active=LANGS.find(function(item){return item.code===current;})||LANGS[0];
  var trigger=document.createElement('button');
  trigger.type='button';
  trigger.className='bw-language-trigger';
  trigger.setAttribute('aria-label','Select language');
  trigger.setAttribute('aria-expanded','false');
  trigger.innerHTML='<span class="bw-language-flag" aria-hidden="true">'+active.flag+'</span><span class="bw-language-current">'+active.label+'</span><span class="bw-language-chevron" aria-hidden="true"></span>';
  var menu=document.createElement('div');
  menu.className='bw-language-menu';
  menu.setAttribute('role','menu');
  LANGS.forEach(function(item){
   var option=document.createElement('button');
   option.type='button';
   option.className='bw-language-option'+(item.code===current?' is-active':'');
   option.setAttribute('role','menuitem');
   option.innerHTML='<span class="bw-language-flag" aria-hidden="true">'+item.flag+'</span><span>'+item.label+'</span>';
   option.addEventListener('click',function(){chooseLanguage(item.code);});
   menu.appendChild(option);
  });
  trigger.addEventListener('click',function(){
   var open=wrap.classList.toggle('is-open');
   trigger.setAttribute('aria-expanded',open?'true':'false');
  });
  document.addEventListener('click',function(event){
   if(!wrap.contains(event.target)){
    wrap.classList.remove('is-open');
    trigger.setAttribute('aria-expanded','false');
   }
  });
  wrap.appendChild(trigger);
  wrap.appendChild(menu);
  var actions=document.querySelector('.header-actions');
  var header=document.querySelector('.site-header');
  if(actions){
   var book=actions.querySelector('.book-now-link');
   if(book)actions.insertBefore(wrap,book);
   else actions.insertBefore(wrap,actions.firstChild);
  }else if(header){
   header.appendChild(wrap);
   wrap.style.position='absolute';
   wrap.style.right='22px';
   wrap.style.top='18px';
  }else{
   document.body.appendChild(wrap);
   wrap.style.position='fixed';
   wrap.style.top='16px';
   wrap.style.right='18px';
  }
 }
 window.googleTranslateElementInit=function(){
  if(isKoPath())return;
  if(!window.google||!google.translate)return;
  new google.translate.TranslateElement({
   pageLanguage:'en',
   includedLanguages:'ko,zh-CN,es,fr,ja',
   autoDisplay:false,
   layout:google.translate.TranslateElement.InlineLayout.SIMPLE
  },'bw-google-translate');
  var selected=readLanguage();
  if(selected==='en')return;
  var attempts=0;
  var timer=window.setInterval(function(){
   attempts++;
   var combo=document.querySelector('.goog-te-combo');
   if(combo){
    if(combo.value!==selected){
     combo.value=selected;
     combo.dispatchEvent(new Event('change',{bubbles:true}));
    }
    window.clearInterval(timer);
   }else if(attempts>=40){
    window.clearInterval(timer);
   }
  },250);
 };
 function initBwLanguage(){
  if(isKoPath()){setSavedLanguage('ko');}
  mountSelector();applyCuratedLanguage();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initBwLanguage);
 else initBwLanguage();
 if(!isKoPath()){
  var script=document.createElement('script');
  script.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async=true;
  document.head.appendChild(script);
 }
})();