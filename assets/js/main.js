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

const photoButtons = document.querySelectorAll('[data-photo]');
const portrait = document.querySelector('#portrait-image');
let photoRequest = 0;
photoButtons.forEach(button => {
  button.addEventListener('click', async () => {
    const request = ++photoRequest;
    if (button.getAttribute('aria-pressed') === 'true') return;
    const next = new Image();
    next.src = 'assets/images/' + button.dataset.photo + '.jpg';
    try { await next.decode(); } catch { return; }
    if (request !== photoRequest) return;
    portrait.src = next.src;
    portrait.alt = button.dataset.alt;
    portrait.classList.add('changed');
    photoButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  });
});
portrait.addEventListener('animationend', () => portrait.classList.remove('changed'));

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
