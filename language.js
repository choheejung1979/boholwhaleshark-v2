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
  if(code==='en')clearTranslationCookies();
  else writeTranslationCookie(code);
  /* Reload consistently so Google Translate starts from a clean page state. */
  location.reload();
 }

 function applyCuratedLanguage(){
  var code=readLanguage();
  document.documentElement.classList.remove('bw-lang-en','bw-lang-ko','bw-lang-zh-CN','bw-lang-ja','bw-lang-es','bw-lang-fr');
  document.documentElement.classList.add('bw-lang-'+code);
  var heroTitle=document.querySelector('.hero-copy h1');
  var heroSub=document.querySelector('.hero-copy .script-line');
  var copy={
   en:{title:"Discover Bohol's<br><span>Gentle Giants.</span>",sub:"One unforgettable encounter."},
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
   "Choose the way":{ko:"원하는 투어를","zh-CN":"选择适合您的",ja:"お好みのプランを"},
   "you go.":{ko:"선택해 보세요.","zh-CN":"鲸鲨体验。",ja:"お選びください。"},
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


  var extendedLabels={"en":{},"ko":{"BOHOL · PHILIPPINES":"보홀 · 필리핀","FIELD REPORT":"현장 리포트","Updated daily":"매일 업데이트","Today's Field Video":"오늘의 현장 영상","Daily Update":"일일 업데이트","Today's Field Report":"오늘의 현장 리포트","SEA / WAVE":"바다 / 파도 상태","Wave conditions":"파도 상태","WEATHER":"날씨","Morning conditions":"현지 날씨","VISIBILITY":"수중 시야","Water clarity":"물속 시야","CROWD":"방문객 혼잡도","Expected today":"오늘의 예상 혼잡도","Field conditions are updated daily.":"현장 상황은 매일 업데이트됩니다.","VIEW PAST CONDITIONS":"지난 현장 기록 보기","Browse previous daily reports, sea conditions and videos":"지난 날짜의 현장 리포트와 바다 상태, 영상을 확인해 보세요.","SECURE PAYMENTS":"안전한 결제","Processed by":"결제 처리","TOUR TYPES":"투어 종류","Four simple ways to book your whale shark experience in Bohol.":"보홀 고래상어 투어를 즐기는 네 가지 방법을 확인해 보세요.","01 / BASIC":"01 / 기본 상품","Ticket Only":"입장권만","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"교통편을 직접 준비하시는 분께 추천하는 가장 기본적인 입장권 상품입니다.","FILIPINO":"필리핀 국적","FOREIGNER":"외국인","VIEW DETAILS":"상세 보기","02 / TRANSFER":"02 / 픽업 포함","Pick-up & Drop-off":"픽업 & 드롭","A smooth door-to-door option with pickup and drop-off arranged for you.":"미팅 장소 왕복 이동이 포함되어 편리하게 이용할 수 있는 조인 투어입니다.","PICKUP":"픽업","DROP-OFF":"드롭","03 / PRIVATE":"03 / 단독 투어","Private Tour":"단독 투어","Keep the day entirely yours with a private setup built around your group.":"우리 일행만을 위한 전용 가이드와 차량으로 여유롭게 즐기는 투어입니다.","PRIVATE":"단독 진행","FLEXIBLE":"우리 일행 전용","04 / COMBO":"04 / 콤보 투어","Whale Shark + Napaling":"고래상어 + 나팔링","Make it a full ocean day by pairing the whale shark experience with Napaling.":"고래상어 관람과 나팔링 스노클링을 하루에 함께 즐기는 프라이빗 콤보입니다.","2 EXPERIENCES":"두 가지 체험","FULL DAY":"하루 일정","FIND YOUR PERFECT TOUR":"나에게 맞는 투어 찾기","Compare Our Tour Packages.":"투어 상품 비교","See what is included in each experience and choose the one that suits your trip.":"각 상품에 포함된 내용을 비교하고 여행 스타일에 맞는 투어를 선택해 보세요.","WHAT'S INCLUDED":"포함 사항 비교","GREAT VALUE":"합리적인 선택","VIP":"프라이빗","Whale shark admission ticket":"고래상어 관람 입장권","Required entrance / tour fees":"필수 입장료 및 투어 관련 비용","Transportation":"교통편","Not included":"불포함","Round-trip from meeting point":"미팅 장소 왕복 이동","Hotel pick-up & drop-off":"호텔 픽업 및 드롭","Guide service":"가이드 서비스","Local guide":"현지 가이드","Snorkeling equipment":"스노클링 장비","Mask & life jacket":"마스크 및 구명조끼","Fins, mask & life jacket":"오리발, 마스크 및 구명조끼","Underwater photography":"수중 촬영","Light snacks":"간단한 간식","Snorkeling at Napaling Reef":"나팔링 포인트 스노클링","Join-in tour":"조인 투어","Choose your tour":"투어 선택","Prices are per person. Pick-up & Drop-off is a join-in tour with a meeting point at Jumbo Crab. Private tour transportation is arranged from your hotel. All activities are subject to local operating rules and sea conditions.":"표시된 금액은 1인 기준입니다. 픽업 & 드롭 상품은 점보크랩 미팅 장소에서 출발하는 조인 투어입니다. 단독 투어는 호텔 픽업으로 진행됩니다. 모든 일정은 현지 운영 규정과 해상 상황에 따라 변경될 수 있습니다.","THE EXPERIENCE":"고래상어 알아보기","Meet the ocean's":"바다의 거대한 친구","gentle giant.":"고래상어를 만나보세요.","The whale shark is the largest fish in the ocean — a calm, filter-feeding giant that moves through warm tropical waters. Despite its enormous size, it feeds mainly on tiny plankton and other small organisms.":"고래상어는 바다에서 가장 큰 어류로, 따뜻한 열대 바다를 유영하며 플랑크톤과 작은 생물을 먹고 살아가는 온순한 여과 섭식 동물입니다.","Seeing one in the water is a rare reminder of how extraordinary the marine world can be. The best encounter is a respectful one: observe, give it space, and let the animal decide where to go.":"바다에서 고래상어를 만나는 경험은 해양 생태계의 경이로움을 느끼게 해줍니다. 충분한 거리를 두고 관찰하며 고래상어가 스스로 움직일 수 있도록 배려해 주세요.","OUR OCEAN, OUR RESPONSIBILITY":"우리의 바다, 우리의 책임","Protect the giants.":"고래상어를 보호해 주세요.","Preserve the blue.":"푸른 바다를 지켜주세요.","Whale sharks are wild animals, not attractions that can be directed or controlled. Their future depends on healthy oceans and responsible human behavior.":"고래상어는 통제할 수 있는 관광 대상이 아닌 야생동물입니다. 고래상어의 미래는 건강한 바다와 방문객의 책임 있는 행동에 달려 있습니다.","Every visitor has a role to play. Keep a respectful distance, follow the crew's instructions, and never interfere with a whale shark's natural movement. A good memory should never come at the expense of marine life.":"방문객 모두가 해양 생물을 보호할 책임이 있습니다. 안전거리를 지키고 현장 스태프의 안내를 따라주세요. 소중한 추억이 해양 생물에게 피해를 주어서는 안 됩니다.","BEFORE YOU ENTER THE WATER":"입수 전 확인 사항","Safety & encounter":"안전하고 배려하는","guidelines.":"관람 수칙","These simple rules help keep you safe while reducing stress and disturbance to whale sharks and other marine life.":"아래 수칙은 방문객의 안전을 지키고 고래상어와 해양 생물의 스트레스를 줄이기 위한 안내입니다.","RESPONSIBLE BEHAVIOR":"책임 있는 관람","DO'S":"지켜주세요","WHAT TO AVOID":"주의할 행동","DON'TS":"하지 마세요","PLEASE READ BEFORE BOOKING":"예약 전 꼭 확인하세요","Important information":"중요 안내","Whale sharks are wild. Sightings are not guaranteed on every trip.":"고래상어는 야생동물이며 매 투어마다 관람이 보장되는 것은 아닙니다.","Tour operation may change due to weather, sea conditions, or local marine regulations.":"날씨와 해상 상황, 현지 해양 규정에 따라 투어 일정이 변경될 수 있습니다.","For your safety and the animals' welfare, follow all instructions from your guide and crew.":"방문객의 안전과 동물 보호를 위해 가이드와 현장 스태프의 안내를 따라주세요.","Guests participate at their own risk and are responsible for following the safety briefing.":"투어 참여자는 안전 안내를 숙지하고 이에 따라야 하며, 본인의 책임하에 활동에 참여합니다.","FAQ":"자주 묻는 질문","Good to know":"투어 전 알아두세요","before you go.":"출발 전 확인 사항","Quick answers about choosing your tour, getting ready, and enjoying a safe whale shark encounter in Bohol.":"투어 선택부터 준비 사항, 안전한 고래상어 관람까지 자주 묻는 질문을 정리했습니다.","Which whale shark tour should I choose?":"어떤 고래상어 투어를 선택하면 좋을까요?","What is included in each tour?":"각 투어에는 어떤 내용이 포함되나요?","Where do I meet the team?":"어디에서 미팅하나요?","What time does the tour start?":"투어는 몇 시에 시작하나요?","Can I touch or swim close to a whale shark?":"고래상어를 만지거나 가까이에서 수영해도 되나요?","Are whale shark sightings guaranteed?":"고래상어 관람이 보장되나요?","Is underwater photography included?":"수중 촬영이 포함되어 있나요?","What happens if the weather or sea conditions are poor?":"날씨나 해상 상황이 좋지 않으면 어떻게 되나요?","EXPLORE MORE OF BOHOL":"보홀 더 둘러보기","More ways to":"보홀을 더 특별하게","experience Bohol.":"즐기는 방법","Discover more of the island with BOHOLTRIP. Start with our top experiences, then explore even more tours around Bohol.":"보홀트립과 함께 섬 곳곳의 매력을 만나보세요. 인기 투어부터 다양한 보홀 액티비티까지 둘러볼 수 있습니다.","Balicasag Island Hopping":"발리카삭 호핑투어","Discover crystal-clear waters, vibrant reefs and sea turtles":"맑은 바다와 산호초, 바다거북을 만나보세요","EXPLORE TOUR ↗":"투어 둘러보기 ↗","Bohol Countryside Tour":"보홀 육상투어","Explore the Chocolate Hills, Loboc River and island highlights":"초콜릿힐과 로복강 등 보홀의 주요 명소를 둘러보세요","Bohol Firefly Tour":"보홀 반딧불 투어","Enjoy a magical evening surrounded by glowing fireflies":"반짝이는 반딧불과 함께 특별한 저녁을 즐겨보세요","MORE BOHOL TOURS ↗":"보홀 투어 더 보기 ↗","OUR NETWORK":"파트너 네트워크","TRUSTED BY":"함께하는 파트너","& IN PARTNERSHIP WITH":"협력 기관 및 파트너","CUSTOMER INFORMATION":"고객 안내","Policies &":"이용 정책 및","Information.":"고객 정보","Important information about reservations, payments, cancellations, privacy and customer support.":"예약, 결제, 취소, 개인정보 및 고객 지원에 관한 중요한 안내입니다."},"zh-CN":{"BOHOL · PHILIPPINES":"薄荷岛 · 菲律宾","FIELD REPORT":"现场报告","Updated daily":"每日更新","Today's Field Video":"今日现场视频","Daily Update":"每日动态","Today's Field Report":"今日现场报告","SEA / WAVE":"海况 / 海浪","Wave conditions":"海浪情况","WEATHER":"天气","Morning conditions":"当地天气","VISIBILITY":"水下能见度","Water clarity":"水下清晰度","CROWD":"游客情况","Expected today":"今日预计人数","Field conditions are updated daily.":"现场情况每日更新。","VIEW PAST CONDITIONS":"查看往期海况","Browse previous daily reports, sea conditions and videos":"查看往期现场报告、海况和视频。","SECURE PAYMENTS":"安全支付","Processed by":"支付服务由","TOUR TYPES":"旅游套餐","Four simple ways to book your whale shark experience in Bohol.":"四种方式，轻松预订薄荷岛鲸鲨体验。","01 / BASIC":"01 / 基础套餐","Ticket Only":"仅门票","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"适合已有交通安排的游客，提供最基础的鲸鲨观赏门票。","FILIPINO":"菲律宾籍","FOREIGNER":"外国游客","VIEW DETAILS":"查看详情","02 / TRANSFER":"02 / 接送套餐","Pick-up & Drop-off":"接送服务","A smooth door-to-door option with pickup and drop-off arranged for you.":"包含集合地点往返接送，出行更加方便。","PICKUP":"接送","DROP-OFF":"送回","03 / PRIVATE":"03 / 私人包团","Private Tour":"私人包团","Keep the day entirely yours with a private setup built around your group.":"专属导游和车辆，为您的团队安排私人行程。","PRIVATE":"私人行程","FLEXIBLE":"专属安排","04 / COMBO":"04 / 组合套餐","Whale Shark + Napaling":"鲸鲨 + 纳帕林","Make it a full ocean day by pairing the whale shark experience with Napaling.":"一天体验鲸鲨观赏和纳帕林浮潜的私人组合行程。","2 EXPERIENCES":"两项体验","FULL DAY":"一日行程","FIND YOUR PERFECT TOUR":"选择适合您的行程","Compare Our Tour Packages.":"比较旅游套餐","See what is included in each experience and choose the one that suits your trip.":"比较各套餐包含的服务，选择适合您旅行计划的体验。","WHAT'S INCLUDED":"费用包含项目","GREAT VALUE":"超值选择","VIP":"私人专属","Whale shark admission ticket":"鲸鲨观赏门票","Required entrance / tour fees":"必要门票及相关费用","Transportation":"交通","Not included":"不包含","Round-trip from meeting point":"集合地点往返接送","Hotel pick-up & drop-off":"酒店接送","Guide service":"导游服务","Local guide":"当地导游","Snorkeling equipment":"浮潜装备","Mask & life jacket":"面镜及救生衣","Fins, mask & life jacket":"脚蹼、面镜及救生衣","Underwater photography":"水下摄影","Light snacks":"简单点心","Snorkeling at Napaling Reef":"纳帕林浮潜","Join-in tour":"拼团行程","Choose your tour":"选择套餐","THE EXPERIENCE":"鲸鲨体验","OUR OCEAN, OUR RESPONSIBILITY":"海洋由我们共同守护","Protect the giants.":"守护海洋巨人。","Preserve the blue.":"保护蔚蓝海洋。","BEFORE YOU ENTER THE WATER":"下水前须知","Safety & encounter":"安全观赏","guidelines.":"指南","RESPONSIBLE BEHAVIOR":"文明观赏","DO'S":"请遵守","WHAT TO AVOID":"请避免","DON'TS":"禁止事项","PLEASE READ BEFORE BOOKING":"预订前请阅读","Important information":"重要信息","FAQ":"常见问题","Good to know":"出行须知","before you go.":"出发前请了解","EXPLORE MORE OF BOHOL":"探索更多薄荷岛","More ways to":"更多方式","experience Bohol.":"体验薄荷岛之美","Balicasag Island Hopping":"巴里卡萨岛跳岛游","Bohol Countryside Tour":"薄荷岛陆地观光","Bohol Firefly Tour":"薄荷岛萤火虫之旅","OUR NETWORK":"合作网络","TRUSTED BY":"值得信赖的合作伙伴","CUSTOMER INFORMATION":"客户信息","Policies &":"政策与","Information.":"信息"},"ja":{"BOHOL · PHILIPPINES":"ボホール · フィリピン","FIELD REPORT":"現地レポート","Updated daily":"毎日更新","Today's Field Video":"本日の現地動画","Daily Update":"デイリー更新","Today's Field Report":"本日の現地レポート","SEA / WAVE":"海況 / 波","Wave conditions":"波の状態","WEATHER":"天気","Morning conditions":"現地の天気","VISIBILITY":"水中の透明度","Water clarity":"水中の見通し","CROWD":"混雑状況","Expected today":"本日の予想","Field conditions are updated daily.":"現地の状況は毎日更新しています。","VIEW PAST CONDITIONS":"過去の状況を見る","Browse previous daily reports, sea conditions and videos":"過去の現地レポート、海況、動画をご覧いただけます。","SECURE PAYMENTS":"安全なお支払い","Processed by":"決済処理：","TOUR TYPES":"ツアープラン","Four simple ways to book your whale shark experience in Bohol.":"ボホールのジンベエザメ体験を楽しむ4つのプランをご紹介します。","01 / BASIC":"01 / ベーシック","Ticket Only":"入場券のみ","The simplest way to meet the gentle giants. Ideal when you already have your own transport.":"移動手段をご自身で手配される方におすすめの、入場券のみのシンプルなプランです。","FILIPINO":"フィリピン国籍","FOREIGNER":"外国籍","VIEW DETAILS":"詳細を見る","02 / TRANSFER":"02 / 送迎付き","Pick-up & Drop-off":"送迎付き","A smooth door-to-door option with pickup and drop-off arranged for you.":"集合場所までの往復送迎が含まれた便利な混乗ツアーです。","PICKUP":"お迎え","DROP-OFF":"お送り","03 / PRIVATE":"03 / プライベート","Private Tour":"貸切ツアー","Keep the day entirely yours with a private setup built around your group.":"専属ガイドと専用車で、ご自身のグループだけで楽しめるプランです。","PRIVATE":"貸切","FLEXIBLE":"グループ専用","04 / COMBO":"04 / コンボ","Whale Shark + Napaling":"ジンベエザメ + ナパリン","Make it a full ocean day by pairing the whale shark experience with Napaling.":"ジンベエザメ観賞とナパリンでのシュノーケリングを一日で楽しむ貸切プランです。","2 EXPERIENCES":"2つの体験","FULL DAY":"1日プラン","FIND YOUR PERFECT TOUR":"ぴったりのプランを見つける","Compare Our Tour Packages.":"ツアープランを比較","See what is included in each experience and choose the one that suits your trip.":"各プランの内容を比較して、ご旅行に合った体験をお選びください。","WHAT'S INCLUDED":"含まれるサービス","GREAT VALUE":"お得なプラン","VIP":"プライベート","Whale shark admission ticket":"ジンベエザメ観賞チケット","Required entrance / tour fees":"必要な入場料・ツアー関連費用","Transportation":"送迎","Not included":"含まれません","Round-trip from meeting point":"集合場所からの往復送迎","Hotel pick-up & drop-off":"ホテル送迎","Guide service":"ガイドサービス","Local guide":"現地ガイド","Snorkeling equipment":"シュノーケリング器材","Mask & life jacket":"マスク・ライフジャケット","Fins, mask & life jacket":"フィン・マスク・ライフジャケット","Underwater photography":"水中撮影","Light snacks":"軽食","Snorkeling at Napaling Reef":"ナパリンでのシュノーケリング","Join-in tour":"混乗ツアー","Choose your tour":"プランを選択","THE EXPERIENCE":"ジンベエザメについて","OUR OCEAN, OUR RESPONSIBILITY":"海を守るのは私たちの責任","Protect the giants.":"大きな海の仲間を守ろう。","Preserve the blue.":"青い海を未来へ。","BEFORE YOU ENTER THE WATER":"入水前のご案内","Safety & encounter":"安全で思いやりのある","guidelines.":"観賞ルール","RESPONSIBLE BEHAVIOR":"責任ある行動","DO'S":"守ること","WHAT TO AVOID":"避けること","DON'TS":"禁止事項","PLEASE READ BEFORE BOOKING":"ご予約前にお読みください","Important information":"重要なお知らせ","FAQ":"よくある質問","Good to know":"出発前に知っておきたいこと","before you go.":"ご確認ください","EXPLORE MORE OF BOHOL":"ボホールをもっと楽しむ","More ways to":"もっと多くの方法で","experience Bohol.":"ボホールを体験しよう","Balicasag Island Hopping":"バリカサグ島ホッピング","Bohol Countryside Tour":"ボホール島内観光","Bohol Firefly Tour":"ボホールのホタルツアー","OUR NETWORK":"パートナーネットワーク","TRUSTED BY":"信頼できるパートナー","CUSTOMER INFORMATION":"お客様向け情報","Policies &":"各種ポリシーと","Information.":"ご案内"}};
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
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){mountSelector();applyCuratedLanguage();});
 else {mountSelector();applyCuratedLanguage();}
 var script=document.createElement('script');
 script.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
 script.async=true;
 document.head.appendChild(script);
})();