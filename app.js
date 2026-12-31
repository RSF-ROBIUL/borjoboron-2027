'use strict';

const byId = (id) => document.getElementById(id);

const composer = byId('compose-dialog');

const form = byId('wish-form');
const shareLink = byId('share-link');
const shareStatus = byId('share-status');
const fireworks = window.Fireworks;
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const defaultMessage = 'নতুন বছর তোমার জীবনে বয়ে আনুক সুখ, শান্তি আর নতুন স্বপ্নের সাহস। প্রতিটি দিন হোক আপন মানুষদের সঙ্গে আনন্দে ভরা।\n\nশুভ নববর্ষ ২০২৭!';
const fontReady = document.fonts.load('700 48px SolaimanLipi', 'শুভ নববর্ষ ২০২৭').catch(() => []);

const site = 'https://chithi27.pages.dev/';
const online = ['chithi27.pages.dev', 'rsf-robiul.github.io'].includes(location.hostname);
byId('storage').hidden = !online;
const saved = new Map();
let navigation = 0;
const fields = ['to', 'from', 'first', 'second', 'message'];
const limits = { to: 36, from: 36, first: 1000, second: 1000, message: 1000 };
function normalize(value, key) {
  const text = (value || '').toWellFormed();
  return (limits[key] === 1000 ? text : text.replace(/\s+/g, ' ')).trim().slice(0, limits[key]).toWellFormed();
}
function readWish() {
  const hash = new URLSearchParams(location.hash.slice(1));
  return Object.fromEntries(fields.map((key) => [key, normalize(hash.get(key), key)]));
}
const sample = { to: 'নীলা', from: 'মেঘ', message: '' };
let wish;
let preview = false;
let page = 0;
let run = 0;
let reveal;
const { GOLD, AMBER, PINK, WHITE, VIOLET } = fireworks.colors;

// Firework-main-এর পিরামিডের মতো দুই প্রান্ত থেকে মাঝখানে আসা জোড়া আতশবাজি।
function pyramid() {
  const [width, , ground] = fireworks.size;
  const pairs = width < 700 ? 3 : 5;
  for (let i = 0; i < pairs; i++) {
    const offset = 0.12 + i / pairs * 0.38;
    const y = ground * (0.59 - i / pairs * 0.31);
    const kind = i % 2 ? 'ring' : 'palm';
    fireworks.launch(width * offset, y, kind, GOLD, i * 0.28, null, 0.58);
    fireworks.launch(width * (1 - offset), y, kind, PINK, i * 0.28 + 0.05, null, 0.58);
  }
  fireworks.launch(width / 2, ground * 0.32, 'heart', PINK, pairs * 0.28, null, 0.9);
}

const shapes = ['willow', 'ring', 'palm', 'twin', 'peony', 'heart', 'crackle'];
const hues = [GOLD, PINK, AMBER, WHITE, VIOLET, PINK, GOLD];
let sequence = 0;
let launchTimer;

function ambientBurst() {
  if (document.hidden || lessMotion.matches) return;
  const reading = document.body.dataset.view === 'letters' || composer.open;
  const [width, , ground] = fireworks.size;
  const mobile = width < 620;
  const scale = reading ? 0.32 : mobile ? 0.55 : 0.78;
  const left = sequence % 2 === 0;
  const x = 0.13 + Math.random() * 0.16;
  const y = reading && mobile ? 0.12 : 0.2 + Math.random() * 0.16;
  const index = sequence % shapes.length;
  fireworks.launch(width * (left ? x : 1 - x), ground * y,
    reading ? 'willow' : shapes[index], reading ? GOLD : hues[index], 0, null, scale);
  if (!reading && sequence % 4 === 0) {
    fireworks.launch(width * (left ? 1 - x : x), ground * 0.26,
      'palm', AMBER, 0.22, null, scale);
  }
  sequence++;
  launchTimer = setTimeout(ambientBurst, reading ? 4200 : 700 + Math.random() * 600);
}

function syncSky() {
  clearTimeout(launchTimer);
  const quiet = document.body.dataset.view === 'letters' || composer.open;
  fireworks.sound.volume(quiet ? 0.25 : 1);
  fireworks.sound.set(!document.hidden && byId('sound').getAttribute('aria-pressed') === 'true');
  if (document.hidden || lessMotion.matches) {
    fireworks.pause();
    if (lessMotion.matches) {
      fireworks.reset();
      byId('name').classList.add('lit');
      byId('read').hidden = false;
    }
    return;
  }
  fireworks.start();
  ambientBurst();
}

function show(section) {
  const turningPage = section === 'letters' && document.body.dataset.view === 'letters';
  document.body.dataset.view = section;
  for (const element of document.querySelectorAll('main section')) {
    element.hidden = element.id !== section;
  }
  byId('back').hidden = section === 'welcome';
  byId('back').textContent = preview ? '← সম্পাদনায় ফিরুন' : '← প্রথম পাতা';
  window.scrollTo(0, 0);
  clearTimeout(reveal);

  run++;
  if (!turningPage) fireworks.reset();
  const active = byId(section);
  active.tabIndex = -1;
  active.focus({ preventScroll: true });
  if (!turningPage) syncSky();
}

async function begin(data, editing = false) {
  wish = data;
  preview = editing;
  composer.close();
  show('opening');
  const session = run;
  const name = byId('name');
  name.textContent = wish.to;
  name.classList.toggle('long', wish.to.length > 6);
  name.classList.toggle('compact', wish.to.length > 20);
  name.classList.remove('lit');
  byId('read').hidden = !lessMotion.matches;
  if (lessMotion.matches) {
    name.classList.add('lit');
    return;
  }
  await Promise.race([fontReady, new Promise(resolve => setTimeout(resolve, 1200))]);
  if (session !== run) return;
  fireworks.play([{ words: wish.to, c: fireworks.colors.GOLD, hold: 3 }], () => {
    if (session === run) name.classList.add('lit');
  });
  reveal = setTimeout(() => {
    byId('read').hidden = false;

  }, 2200);
}

function letter(index) {
  const direction = document.body.dataset.view === 'letters' && index < page ? -1 : 1;
  page = index;
  const notes = [
    [wish.first ? '' : 'ফেলে আসা দিনগুলো', wish.first || 'পুরোনো বছরের কিছু দিন হয়তো আবার ফিরে পেতে ইচ্ছে করে। আর কিছু দিন পেরিয়ে এসেছ বলেই আজ একটু স্বস্তি লাগে। দুটোই থাকুক এই চিঠির ভাঁজে।'],
    [wish.second ? '' : 'একটু সময় তোমার হোক', wish.second || 'নতুন বছরের কোনো এক অলস বিকেলে ফোনটা সরিয়ে রেখো। জানালার পাশে বসে চা খেয়ো। সেদিন কারও তাড়া থাকবে না, তোমারও না। এমন অনেক বিকেল আসুক।'],
    ['প্রিয় ' + wish.to + ',', wish.message || defaultMessage]
  ];
  byId('number').textContent = ['প্রথম চিঠি', 'দ্বিতীয় চিঠি', 'শেষ চিঠি'][index];
  document.querySelectorAll('.markers i').forEach((dot, position) => {
    dot.classList.toggle('selected', position === index);
  });
  byId('subject').textContent = notes[index][0];
  byId('note').textContent = notes[index][1];
  byId('signature').textContent = index === 2 && wish.from ? 'ইতি, ' + wish.from : '';
  byId('previous').hidden = index === 0;
  byId('next').textContent = index === 2 ? 'আকাশে ফিরে চলো ✦' : 'পরের চিঠি →';
  show('letters');
  document.querySelector('.writing').scrollTop = 0;
  if (!lessMotion.matches) {
    document.querySelector('article').animate([
      { transform: `perspective(900px) translateY(16px) rotateY(${direction * 62}deg)`, opacity: 0 },
      { transform: `perspective(900px) rotateY(${-direction * 3}deg)`, opacity: 1, offset: 0.75 },
      { transform: 'none', opacity: 1 }
    ], { duration: 620, easing: 'ease-out' });
  }
}

function finish() {
  byId('dear').textContent = wish.to;
  byId('status').textContent = '';
  show('final');
  if (!lessMotion.matches) pyramid();
}

async function route() {
  const ticket = ++navigation;
  composer.close();
  const id = new URLSearchParams(location.search).get('w');
  const notice = byId('notice');
  notice.textContent = '';
  if (id && online && !location.hash) {
    show('welcome');
    notice.textContent = 'চিঠি খোলা হচ্ছে…';
    try {
      if (!/^[a-f0-9]{16}$/.test(id)) throw new Error();
      const response = await fetch(site + 'api/wish?id=' + id);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (ticket !== navigation) return;
      notice.textContent = '';
      saved.set(JSON.stringify(data), Promise.resolve(site + '?w=' + id));
      begin(data);
    } catch {
      if (ticket === navigation) notice.textContent = 'চিঠি খোলা যায়নি। লিংকটি যাচাই করে একটু পরে আবার খুলুন।';
    }
    return;
  }
  const data = readWish();
  if (data.to) begin(data);
  else show('welcome');
}
function compose() {
  composer.showModal();
  form.elements.to.focus();
}
async function urlFor(data) {
  if (online) {
    const body = JSON.stringify(data);
    if (!saved.has(body)) {
      const pending = fetch(site + 'api/wish', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body
      }).then(async response => {
        if (!response.ok) throw new Error();
        const { id } = await response.json();
        if (!/^[a-f0-9]{16}$/.test(id)) throw new Error();
        return site + '?w=' + id;
      }).catch(error => {
        saved.delete(body);
        throw error;
      });
      saved.set(body, pending);
    }
    return saved.get(body);
  }
  const url = new URL(location.href);
  url.hash = new URLSearchParams(Object.entries(data).filter(([, value]) => value));
  return url.href;
}

async function share(url, status, copyOnly = false) {
  status.textContent = '';
  if (navigator.share && !copyOnly) {
    try {
      await navigator.share({ title: 'শুভ নববর্ষ ২০২৭', url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'লিংক কপি হয়েছে। প্রিয়জনকে পাঠিয়ে দিন।';
  } catch {
    window.prompt('শুভেচ্ছার লিংক কপি করুন', url);
  }
}

function readDraft() {
  form.elements.to.setCustomValidity(form.elements.to.value.trim() ? '' : 'প্রাপকের নাম লিখুন।');
  if (!form.reportValidity()) return null;
  return Object.fromEntries(fields.map((key) => [key, normalize(form.elements[key].value, key)]));
}

form.elements.to.addEventListener('invalid', () => {
  if (!form.elements.to.value.trim()) form.elements.to.setCustomValidity('প্রাপকের নাম লিখুন।');
});
form.addEventListener('input', () => {
  form.elements.to.setCustomValidity('');
  byId('share-result').hidden = true;
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const draft = readDraft();
  if (!draft) return;
  const progress = byId('progress');
  const submit = form.querySelector('[type=submit]');
  submit.disabled = true;
  progress.textContent = 'লিংক তৈরি হচ্ছে…';
  try {
    const link = await urlFor(draft);
    progress.textContent = '';
    if (fields.some(key => normalize(form.elements[key].value, key) !== draft[key])) return;
    shareLink.value = link;
  } catch {
    progress.textContent = 'লিংক তৈরি হয়নি। আবার চেষ্টা করুন।';
    return;
  } finally {
    submit.disabled = false;
  }
  byId('share-result').hidden = false;
  shareStatus.textContent = location.protocol === 'file:' ? 'স্থানীয় লিংক। পাঠানোর জন্য লাইভ সাইটে খুলুন।' : '';
  shareLink.focus();
  shareLink.select();
});
byId('preview-gift').onclick = () => {
  const draft = readDraft();
  if (draft) begin(draft, true);
};
byId('copy-link').onclick = () => share(shareLink.value, shareStatus, true);
byId('send').onclick = () => share(shareLink.value, shareStatus);
byId('share').onclick = async () => {
  const status = byId('status');
  status.textContent = 'লিংক তৈরি হচ্ছে…';
  try {
    await share(await urlFor(wish), status);
  } catch {
    status.textContent = 'লিংক তৈরি হয়নি। আবার চেষ্টা করুন।';
  }
};
byId('read').onclick = () => letter(0);
byId('close-letter').onclick = () => begin(wish, preview);
byId('previous').onclick = () => letter(page - 1);
byId('next').onclick = () => page === 2 ? finish() : letter(page + 1);
byId('replay').onclick = () => begin(wish, preview);
byId('back').onclick = () => {
  if (!preview) history.replaceState(null, '', location.pathname);
  show('welcome');
  if (preview) compose();
};
byId('demo').onclick = () => begin(sample);
byId('compose').onclick = compose;
byId('write').onclick = compose;
document.querySelector('[data-close]').onclick = () => composer.close();
byId('sound').onclick = (event) => {
  const button = event.currentTarget;
  const enabled = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(enabled));
  button.title = enabled ? 'শব্দ বন্ধ' : 'শব্দ চালু';
  button.setAttribute('aria-label', button.title);
  fireworks.sound.set(enabled);
};
fireworks.loop(false);
fireworks.lively(0);
document.addEventListener('visibilitychange', syncSky);
lessMotion.addEventListener('change', syncSky);
new MutationObserver(() => {
  if (composer.open) fireworks.reset();
  syncSky();
}).observe(composer, { attributes: true, attributeFilter: ['open'] });
window.addEventListener('hashchange', route);
route();
