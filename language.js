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