// Tơ Hồng — trang đăng ký hồ sơ
import { CITIES, EDU, MARITAL, GOALS, INTERESTS, LIMITS, cleanProfile, esc } from './core.js';
import { submitProfile, demo } from './store.js';

const $ = (id) => document.getElementById(id);
const f = $('f');
const STEPS = [
  ['name', 'gender', 'birthYear', 'city', 'height', 'job', 'education', 'marital', 'about'],
  ['seekGender', 'seekAge', 'goal', 'interests'],
  ['phone', 'facebook', 'contactTime', 'consent'],
];
const DRAFT = 'tohong-draft';
let step = 0;

$('demoBanner').hidden = !demo;
const opts = (obj) => Object.entries(obj).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
$('city').insertAdjacentHTML('beforeend', CITIES.map((c) => `<option>${esc(c)}</option>`).join(''));
$('education').insertAdjacentHTML('beforeend', opts(EDU));
$('marital').insertAdjacentHTML('beforeend', opts(MARITAL));
$('goals').innerHTML = Object.entries(GOALS).map(([v, t]) => `<label><input type="radio" name="goal" id="goal-${v}" value="${v}"><span>${esc(t)}</span></label>`).join('');
$('interests').innerHTML = INTERESTS.map((t, i) => `<label><input type="checkbox" name="interests" id="i-${i}" value="${esc(t)}"><span>${esc(t)}</span></label>`).join('');

function values() {
  const fd = new FormData(f);
  const o = Object.fromEntries(fd.entries());
  o.interests = fd.getAll('interests');
  o.seekNear = $('seekNear').checked;
  o.consent = $('consent').checked;
  return o;
}

// Bản nháp: giữ chữ đã gõ nếu lỡ tải lại trang
function saveDraft() {
  try { const v = values(); delete v.website; localStorage.setItem(DRAFT, JSON.stringify(v)); } catch {}
}
function loadDraft() {
  let d;
  try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch {}
  if (!d) return;
  for (const el of f.elements) {
    if (!el.name || el.name === 'website' || !(el.name in d)) continue;
    const v = d[el.name];
    if (el.type === 'radio') el.checked = el.value === v;
    else if (el.type === 'checkbox') el.checked = Array.isArray(v) ? v.includes(el.value) : v === true;
    else el.value = v;
  }
}

function aboutCount() { $('aboutCount').textContent = `(${$('about').value.length}/${LIMITS.about})`; }

function box(k) { return f.querySelector(`[data-for="${k}"]`) || $(k)?.closest('.field'); }
function showErrors(errors, keys) {
  f.querySelectorAll('.err').forEach((e) => e.remove());
  f.querySelectorAll('.bad').forEach((e) => e.classList.remove('bad'));
  let first;
  for (const k of keys) {
    if (!errors[k]) continue;
    const b = box(k);
    if (!b) continue;
    b.classList.add('bad');
    const p = document.createElement('p');
    p.className = 'err';
    p.textContent = errors[k];
    b.append(p);
    first ||= b;
  }
  first?.querySelector('input,select,textarea')?.focus();
  return !first;
}

function go(n) {
  step = n;
  f.querySelectorAll('fieldset').forEach((fs) => { fs.hidden = Number(fs.dataset.step) !== n; });
  [...$('steps').children].forEach((d, i) => d.classList.toggle('on', i <= n));
  $('back').hidden = n === 0;
  $('next').textContent = n === STEPS.length - 1 ? 'Gửi hồ sơ' : 'Tiếp tục';
  $('formErr').hidden = true;
  f.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

f.addEventListener('input', (e) => {
  if (e.target.id === 'about') aboutCount();
  if (e.target.name === 'interests') {
    const on = f.querySelectorAll('input[name=interests]:checked');
    if (on.length > LIMITS.interests) e.target.checked = false;
  }
  const b = e.target.closest('.bad');
  if (b) { b.classList.remove('bad'); b.querySelector('.err')?.remove(); }
  saveDraft();
});

$('back').addEventListener('click', () => go(step - 1));

f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = values();
  const { data, errors } = cleanProfile(raw);
  if (!showErrors(errors, STEPS[step])) return;
  if (step < STEPS.length - 1) return go(step + 1);
  if (raw.website) return finish(data); // bẫy bot: giả vờ thành công, không lưu
  const btn = $('next');
  btn.disabled = true;
  btn.textContent = 'Đang gửi…';
  try {
    await submitProfile(data);
    finish(data);
  } catch (err) {
    console.error(err);
    $('formErr').textContent = 'Chưa gửi được hồ sơ. Kiểm tra kết nối mạng rồi bấm gửi lại nhé.';
    $('formErr').hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gửi hồ sơ';
  }
});

function finish(d) {
  try { localStorage.removeItem(DRAFT); } catch {}
  f.hidden = true;
  $('done').hidden = false;
  $('doneTitle').textContent = `Cảm ơn ${d.name.split(' ').pop()}, đã nhận hồ sơ!`;
  $('doneText').textContent = `Ban mai mối sẽ gọi cho bạn qua số ${d.phone} trong vài ngày tới để xác nhận.`;
  $('done').scrollIntoView({ block: 'center' });
}

$('again').addEventListener('click', () => {
  f.reset();
  aboutCount();
  $('done').hidden = true;
  f.hidden = false;
  go(0);
});

loadDraft();
aboutCount();
