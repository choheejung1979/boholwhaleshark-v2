
/* GA4: public pageviews and generic CTA events only; avoid checkout, admin and confirmation pages. */
(function(){
  if(window.__boholAnalyticsLoaded || /(?:^|\/)(?:admin|checkout|booking-success|payment-success|payment-failed|payment-cancel|success|cancel)(?:\.html)?(?:\/|$)/i.test(location.pathname))return;
  window.__boholAnalyticsLoaded=true;
  const id="G-JPXMH8CC95";
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
  const safeLocation=location.origin+location.pathname;
  let safeReferrer="";try{if(document.referrer)safeReferrer=new URL(document.referrer).origin;}catch(e){}
  window.gtag('js',new Date());
  window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeLocation,page_referrer:safeReferrer});
  window.gtag('event','page_view',{send_to:id,page_location:safeLocation,page_referrer:safeReferrer,page_title:document.title});
  const loader=document.createElement('script');loader.async=true;loader.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.appendChild(loader);
  document.addEventListener('click',function(ev){
    const a=ev.target instanceof Element?ev.target.closest('a[href], button'):null;if(!a)return;
    let name='';let url;try{if(a.matches('a[href]'))url=new URL(a.href,location.href);}catch(e){}
    if(url && /^(?:api\.whatsapp\.com|wa\.me|www\.whatsapp\.com|whatsapp\.com)$/.test(url.hostname))name='whatsapp_click';
    else if(url && url.origin===location.origin && /(?:^|\/)booking(?:\.html)?(?:\/|$)/i.test(url.pathname))name='book_now_click';
    else if(url && url.origin===location.origin && /(?:^|\/)contact(?:\.html)?(?:\/|$)/i.test(url.pathname))name='contact_click';
    else if(a.id==='payButton')name='payment_button_click';
    if(name) window.gtag('event',name,{send_to:id,page_location:safeLocation,page_referrer:safeReferrer});
  },true);
})();
(() => {
  if (document.querySelector('.site-header')) return;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/header-theme.css?v=20261128-booking';
  document.head.appendChild(css);

  const header = document.createElement('header');
  header.className = 'site-header';
  header.id = 'site-header';
  header.innerHTML = `
    <a class="brand" href="/" aria-label="Bohol Whale Shark home">
      <img class="site-logo" src="/assets/BW%20logo.png?v=20261229-1" alt="Bohol Whale Shark">
    </a>
    <nav class="desktop-nav" aria-label="Main navigation">
      <a href="/bohol-whale-shark-reopening-status">Reopening Status</a>
      <a href="/#tour-types">Tour Types</a>
      <a href="/#faq">FAQ</a>
      <a href="/#more-bohol">Explore Bohol</a>
    </nav>
    <div class="header-actions">
      <a class="book-now-link" href="https://boholwhaleshark.com/booking">Book Now</a>
      <button class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false">
        <span></span><span></span>
      </button>
    </div>
    <nav class="mobile-menu" aria-label="Mobile navigation" aria-hidden="true">
      <a href="/bohol-whale-shark-reopening-status">Reopening Status</a>
      <a href="/#tour-types">Tour Types</a>
      <a href="/#faq">FAQ</a>
      <a href="/#more-bohol">Explore Bohol</a>
      <a class="mobile-book" href="https://boholwhaleshark.com/booking">Book Now</a>
    </nav>
  `;

  document.body.insertBefore(header, document.body.firstChild);

  const toggle = header.querySelector('.menu-toggle');
  const menu = header.querySelector('.mobile-menu');
  const closeMenu = () => {
    header.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-hidden', String(!open));
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 24);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
})();
