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
    <a class="brand" href="/index.html" aria-label="Bohol Whale Shark home">
      <img class="site-logo" src="/assets/BW%20logo.png?v=20260909-4" alt="Bohol Whale Shark">
    </a>
    <nav class="desktop-nav" aria-label="Main navigation">
      <a href="/index.html#today">Today's Update</a>
      <a href="/index.html#tour-types">Tour Types</a>
      <a href="/index.html#faq">FAQ</a>
      <a href="/index.html#more-bohol">Explore Bohol</a>
    </nav>
    <div class="header-actions">
      <a class="book-now-link" href="https://boholwhaleshark.com/booking.html">Book Now</a>
      <button class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false">
        <span></span><span></span>
      </button>
    </div>
    <nav class="mobile-menu" aria-label="Mobile navigation" aria-hidden="true">
      <a href="/index.html#today">Today's Update</a>
      <a href="/index.html#tour-types">Tour Types</a>
      <a href="/index.html#faq">FAQ</a>
      <a href="/index.html#more-bohol">Explore Bohol</a>
      <a class="mobile-book" href="https://boholwhaleshark.com/booking.html">Book Now</a>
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
