'use strict';

const byId = (id) => document.getElementById(id);
const gift = byId('gift-dialog');
const composer = byId('compose-dialog');
const sky = byId('sky-dialog');
const form = byId('wish-form');
const shareLink = byId('share-link');
const shareStatus = byId('share-status');
const fireworks = window.Fireworks;
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const defaultMessage = 'নতুন বছর তোমার জীবনে বয়ে আনুক সুখ, শান্তি আর নতুন স্বপ্নের সাহস। প্রতিটি দিন হোক আপন মানুষদের সঙ্গে আনন্দে ভরা।\n\nশুভ নববর্ষ ২০২৭!';
const fontReady = document.fonts.load('700 48px SolaimanLipi', 'শুভ নববর্ষ ২০২৭').catch(() => []);

// নাম ও বার্তা ঠিকানার # অংশে থাকে।
const fields = ['to', 'from', 'message'];
const limits = { to: 36, from: 36, message: 240 };
function normalize(value, key) {
  const text = (value || '').toWellFormed();
  return (key === 'message' ? text : text.replace(/\s+/g, ' ')).trim().slice(0, limits[key]).toWellFormed();
}
function readWish() {
  const hash = new URLSearchParams(location.hash.slice(1));
  return Object.fromEntries(fields.map((key) => [key, normalize(hash.get(key), key)]));
}
let received = readWish();
let currentWish = received;
let showRun = 0;
let paused = false;
let soundOn = false;

function updateDedication() {
  byId('dedication').textContent = received.to
    ? `প্রিয় ${received.to}, এই উপহার তোমার জন্য।`
    : 'নতুন বছরের প্রথম আলোয়,';
}
updateDedication();

window.addEventListener('hashchange', () => {
  const wish = readWish();
  if (fields.every((key) => wish[key] === received[key])) return;
  received = wish;
  document.querySelector('dialog[open]')?.close();
  updateDedication();
});

// পাতার ভেতরের মেনু প্রাপকের লিংকটি অক্ষত রাখে।
document.querySelectorAll('.masthead a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelector(link.hash).scrollIntoView();
  });
});

// বাংলাদেশে ১ জানুয়ারির মধ্যরাত সব দর্শকের জন্য একই মুহূর্ত।
const newYear = Date.parse('2027-01-01T00:00:00+06:00');
const bangla = new Intl.NumberFormat('bn-BD', { minimumIntegerDigits: 2, useGrouping: false });
const clock = ['days', 'hours', 'minutes', 'seconds'].map(byId);
function updateClock() {
  const seconds = Math.max(0, Math.ceil((newYear - Date.now()) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  clock.forEach((node, index) => {
    const value = bangla.format(values[index]);
    if (node.textContent !== value) node.textContent = value;
  });
  if (!seconds) {
    byId('countdown-title').textContent = 'শুভ নববর্ষ ২০২৭';
    byId('countdown-caption').textContent = 'নতুন বছর শুরু হয়েছে';
    return;
  }
  setTimeout(updateClock, 1000 - Date.now() % 1000 + 12);
}
updateClock();

function showDialog(dialog) {
  const open = document.querySelector('dialog[open]');
  if (open === dialog) return;
  open?.close();
  dialog.showModal();
}

function openGift(wish) {
  currentWish = wish;
  byId('gift-title').textContent = `প্রিয় ${wish.to || 'আপনজন'},`;
  byId('gift-message').textContent = wish.message || defaultMessage;
  const sender = byId('gift-sender');
  sender.textContent = wish.from ? `ইতি, ${wish.from}` : '';
  sender.hidden = !wish.from;
  showDialog(gift);
  byId('gift-title').focus();
}

function launchFinale() {
  const [width, , ground] = fireworks.size;
  const { GOLD, AMBER, WHITE } = fireworks.colors;
  fireworks.launch(width * 0.5, ground * 0.32, 'willow', GOLD, 0);
  fireworks.launch(width * 0.22, ground * 0.49, 'ring', AMBER, 0.85, null, 0.65);
  fireworks.launch(width * 0.78, ground * 0.49, 'twin', WHITE, 0.95, null, 0.65);
}

function showWishInSky() {
  const run = ++showRun;
  fireworks.resize();
  fireworks.reset();
  setPaused(false);
  fontReady.then(() => {
    if (!sky.open || run !== showRun) return;
    const { GOLD, AMBER } = fireworks.colors;
    const name = currentWish.to;
    const sequence = [{ words: name || 'শুভ নববর্ষ', c: GOLD, hold: 3.7 }];
    if (name) sequence.push({ words: 'শুভ নববর্ষ', c: AMBER, hold: 3 });
    if (!lessMotion.matches) sequence.push({ call: launchFinale });
    fireworks.play(sequence);
  });
}

function openSky(wish) {
  currentWish = wish;
  byId('sky-stage').setAttribute('aria-label', wish.to ? `আতশবাজিতে ${wish.to} ও শুভ নববর্ষ লেখা` : 'আতশবাজিতে শুভ নববর্ষ লেখা');
  showDialog(sky);
  byId('sky-title').focus();
  showWishInSky();
}

function setPaused(value) {
  paused = value;
  if (paused) fireworks.pause();
  else fireworks.start();
  fireworks.sound.set(soundOn && !paused);
  byId('pause').textContent = paused ? 'চালিয়ে যান' : 'বিরতি দিন';
  byId('pause').setAttribute('aria-pressed', String(paused));
  byId('launch').disabled = paused;
}

function renderSound() {
  byId('sound').textContent = soundOn ? 'শব্দ বন্ধ' : 'শব্দ চালু';
  byId('sound').setAttribute('aria-pressed', String(soundOn));
}

fireworks.loop(false);
fireworks.lively(0);
byId('open-gift').addEventListener('click', () => openGift(received));
byId('open-sky').addEventListener('click', () => openSky(received));
byId('gift-sky').addEventListener('click', () => openSky(currentWish));
byId('replay').addEventListener('click', showWishInSky);
byId('pause').addEventListener('click', () => setPaused(!paused));
byId('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  fireworks.sound.set(soundOn && !paused);
  renderSound();
});
byId('launch').addEventListener('click', () => {
  const [width, , ground] = fireworks.size;
  fireworks.launch(width / 2, ground * 0.38, byId('shell').value, fireworks.colors.GOLD);
});
sky.addEventListener('close', () => {
  if (sky.open) return;
  showRun++;
  soundOn = false;
  setPaused(true);
  renderSound();
});

document.querySelectorAll('[data-compose]').forEach((button) => {
  button.addEventListener('click', () => {
    showDialog(composer);
    form.elements.to.focus();
  });
});
document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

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
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const wish = readDraft();
  if (!wish) return;
  const url = new URL(location.href);
  const data = new URLSearchParams(Object.entries(wish).filter(([, value]) => value));
  url.hash = data.toString();
  shareLink.value = url.href;
  byId('share-result').hidden = false;
  shareStatus.textContent = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    ? 'এই লিংকটি স্থানীয় ডেমোর জন্য। অন্যকে পাঠাতে হোস্ট করা পাতায় লিংক বানান।'
    : 'লিংকটি কপি করে প্রাপককে পাঠান।';
  shareLink.focus();
  shareLink.select();
});
byId('preview-gift').addEventListener('click', () => {
  const draft = readDraft();
  if (draft) openGift(draft);
});
byId('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareStatus.textContent = 'লিংক কপি হয়েছে।';
  } catch {
    shareLink.focus();
    shareLink.select();
    const copied = document.execCommand('copy');
    shareStatus.textContent = copied ? 'লিংক কপি হয়েছে।' : 'লিংকটি নির্বাচন করা আছে। এখান থেকে কপি করুন।';
  }
});
