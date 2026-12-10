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
function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
navigation.addEventListener('click', () => setMenu(false));
document.addEventListener('click', event => {
  if (!event.target.closest('header')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 720px)').addEventListener('change', () => setMenu(false));

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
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
