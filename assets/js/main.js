'use strict';

const root = document.documentElement;
root.classList.add('js');

const themeButton = document.querySelector('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let preference;
try { preference = localStorage.getItem('theme'); } catch { /* Storage may be disabled. */ }

function applyTheme() {
  const theme = preference || (systemTheme.matches ? 'dark' : 'light');
  root.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#20211e' : '#f8f7f2';
}
applyTheme();
systemTheme.addEventListener('change', applyTheme);
themeButton.addEventListener('click', () => {
  preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  try { localStorage.setItem('theme', preference); } catch { /* Keep the choice for this visit. */ }
});

const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');
const navLinks = Array.from(navigation.querySelectorAll('a[href^="#"]'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const liquidPill = document.createElement('span');
liquidPill.className = 'nav-liquid';
liquidPill.setAttribute('aria-hidden', 'true');
navigation.prepend(liquidPill);

let activeLink = navLinks.find(link => link.getAttribute('href') === location.hash) || navLinks[0];
let currentPillRect = null;
let pillAnimation = null;
let scrollLockUntil = 0;

function spawnLiquidWave(target, event) {
  if (reducedMotion.matches || !('animate' in Element.prototype)) return;
  const rect = target.getBoundingClientRect();
  const isPointer = event && (event.clientX || event.clientY);
  const x = isPointer ? event.clientX - rect.left : rect.width / 2;
  const y = isPointer ? event.clientY - rect.top : rect.height / 2;

  const wave = document.createElement('span');
  wave.className = 'liquid-wave';
  wave.style.left = x + 'px';
  wave.style.top = y + 'px';
  target.append(wave);

  const size = Math.max(rect.width, rect.height);
  const scaleTo = Math.max(3.5, (size / 24) * 2.2);
  const anim = wave.animate([
    { transform: 'scale(.25)', opacity: .9 },
    { transform: `scale(${scaleTo})`, opacity: 0 }
  ], { duration: 540, easing: 'cubic-bezier(.16, 1, .3, 1)' });
  anim.finished.catch(() => {}).finally(() => wave.remove());
}

function setActiveNavLink(link) {
  navLinks.forEach(item => {
    const isCurrent = item === link;
    item.classList.toggle('is-active', isCurrent);
    if (isCurrent) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  });
}

function moveLiquidPill(link, animate = true) {
  if (!link) return;
  activeLink = link;
  setActiveNavLink(link);

  if (navigation.offsetParent === null && getComputedStyle(navigation).display === 'none') return;

  const to = {
    x: link.offsetLeft,
    y: link.offsetTop,
    w: link.offsetWidth,
    h: link.offsetHeight
  };
  if (!to.w || !to.h) return;

  let from = currentPillRect;
  if (pillAnimation) {
    const navRect = navigation.getBoundingClientRect();
    const pillRect = liquidPill.getBoundingClientRect();
    if (pillRect.width && pillRect.height) {
      from = {
        x: pillRect.left - navRect.left - navigation.clientLeft,
        y: pillRect.top - navRect.top - navigation.clientTop,
        w: pillRect.width,
        h: pillRect.height
      };
    }
    pillAnimation.cancel();
    pillAnimation = null;
  }
  const canAnimate = animate && from && !reducedMotion.matches && liquidPill.animate;

  if (!canAnimate) {
    liquidPill.style.width = to.w + 'px';
    liquidPill.style.height = to.h + 'px';
    liquidPill.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
    liquidPill.style.opacity = '1';
    currentPillRect = to;
    return;
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const stretchX = Math.min(1.42, 1 + Math.abs(dx) / 320);
  const squashY = Math.max(.78, 1 / Math.pow(stretchX, .48));
  const midX = from.x + dx * .48;
  const midY = from.y + dy * .48;
  const midW = from.w + (to.w - from.w) * .48;
  const midH = from.h + (to.h - from.h) * .48;
  const overX = to.x + Math.sign(dx) * Math.min(5, Math.abs(dx) * .035);
  const overY = to.y + Math.sign(dy) * Math.min(3, Math.abs(dy) * .035);

  liquidPill.classList.remove('flowing');
  void liquidPill.offsetWidth;
  liquidPill.classList.add('flowing');
  liquidPill.style.opacity = '1';

  pillAnimation = liquidPill.animate([
    {
      width: from.w + 'px',
      height: from.h + 'px',
      transform: `translate3d(${from.x}px, ${from.y}px, 0) scale(1, 1)`
    },
    {
      offset: .38,
      width: midW + 'px',
      height: midH + 'px',
      transform: `translate3d(${midX}px, ${midY}px, 0) scale(${distance > 4 ? stretchX : 1.06}, ${distance > 4 ? squashY : .95})`
    },
    {
      offset: .76,
      width: to.w + 'px',
      height: to.h + 'px',
      transform: `translate3d(${overX}px, ${overY}px, 0) scale(.95, 1.05)`
    },
    {
      width: to.w + 'px',
      height: to.h + 'px',
      transform: `translate3d(${to.x}px, ${to.y}px, 0) scale(1, 1)`
    }
  ], {
    duration: 520,
    easing: 'cubic-bezier(.22, 1, .36, 1)',
    fill: 'forwards'
  });

  currentPillRect = to;
  pillAnimation.finished.then(() => {
    liquidPill.style.width = to.w + 'px';
    liquidPill.style.height = to.h + 'px';
    liquidPill.style.transform = `translate3d(${to.x}px, ${to.y}px, 0)`;
    if (pillAnimation) {
      pillAnimation.cancel();
      pillAnimation = null;
    }
  }).catch(() => {});
}

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  if (open) requestAnimationFrame(() => moveLiquidPill(activeLink, false));
}

menu.addEventListener('click', event => {
  spawnLiquidWave(menu, event);
  setMenu(!navigation.classList.contains('open'));
});
themeButton.addEventListener('click', event => spawnLiquidWave(themeButton, event));

navLinks.forEach(link => {
  link.addEventListener('click', event => {
    scrollLockUntil = performance.now() + 800;
    spawnLiquidWave(link, event);
    moveLiquidPill(link, true);
    if (navigation.classList.contains('open')) {
      setTimeout(() => setMenu(false), 160);
    }
  });
});

document.addEventListener('click', event => {
  if (!event.target.closest('header')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 720px)').addEventListener('change', () => {
  setMenu(false);
  requestAnimationFrame(() => moveLiquidPill(activeLink, false));
});
window.addEventListener('resize', () => moveLiquidPill(activeLink, false));
window.addEventListener('load', () => moveLiquidPill(activeLink, false));
requestAnimationFrame(() => moveLiquidPill(activeLink, false));

if ('IntersectionObserver' in window) {
  const sectionMap = new Map(
    navLinks
      .map(link => [document.querySelector(link.getAttribute('href')), link])
      .filter(([section]) => section)
  );
  const navObserver = new IntersectionObserver(entries => {
    if (performance.now() < scrollLockUntil) return;
    const visible = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    const targetLink = sectionMap.get(visible.target);
    if (targetLink && targetLink !== activeLink) moveLiquidPill(targetLink, true);
  }, { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] });
  sectionMap.forEach((_, section) => navObserver.observe(section));
}
const strip = document.querySelector('.photo-strip');
const photos = Array.from(strip.children);
const nextPhoto = document.querySelector('.next-photo');
const photoCaption = document.querySelector('.photo-caption');
let sliding = false;
nextPhoto.hidden = false;
nextPhoto.addEventListener('click', async () => {
  if (sliding) return;
  sliding = true;
  const current = strip.firstElementChild;
  const next = current.nextElementSibling;
  try {
    await next.decode();
    if (!reducedMotion.matches && strip.animate) {
      const slide = strip.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(-100%)' }
      ], { duration: 420, easing: 'cubic-bezier(.2,.75,.25,1)' });
      await slide.finished;
    }
    strip.append(current);
    current.setAttribute('aria-hidden', 'true');
    next.removeAttribute('aria-hidden');
    photoCaption.textContent = next.dataset.title + ' · ' + (photos.indexOf(next) + 1) + ' / ' + photos.length;
    nextPhoto.setAttribute('aria-label', 'Next photo, ' + next.nextElementSibling.dataset.title);
  } catch {
    photoCaption.textContent = 'Could not load the next photo. Tap to retry.';
  } finally {
    sliding = false;
  }
});

const pipeline = document.querySelector('.pipeline-art');
const replay = pipeline.querySelector('.pipeline-replay');
const stages = pipeline.querySelectorAll('li');

if ('animate' in Element.prototype) {
  let sequence = [];
  function playPipeline() {
    sequence.forEach(animation => animation.cancel());
    if (reducedMotion.matches) return;
    sequence = Array.from(stages, (stage, index) => stage.animate([
      { opacity: .45, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 550, delay: index * 450, easing: 'ease-out', fill: 'backwards' }));
  }
  replay.hidden = false;
  replay.addEventListener('click', playPipeline);
  reducedMotion.addEventListener('change', () => sequence.forEach(animation => animation.cancel()));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      playPipeline();
      observer.disconnect();
    }, { threshold: .65 });
    observer.observe(pipeline);
  }
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('entered');
      observer.unobserve(entry.target);
    });
  });
  document.querySelectorAll('.chapter').forEach(section => observer.observe(section));
}

document.querySelector('#contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const name = fields.get('name').trim();
  const subject = fields.get('subject').trim() || 'Portfolio enquiry from ' + name;
  const body = 'Hi Omkar,\r\n\r\n' + fields.get('message').trim() + '\r\n\r\n' + name + ' (' + fields.get('email').trim() + ')';
  document.querySelector('#status').textContent = 'Continue in your email app to send your message.';
  window.location.href = document.querySelector('#email-link').href + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
});
