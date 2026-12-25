// Tơ Hồng — trang quản lý của ban mai mối
import { GENDERS, SEEK, GOALS, MARITAL, EDU, STATUS, MATCH_STATUS, CITIES, INTERESTS, age, suggestions, compatibility, filterProfiles, esc } from './core.js';
import * as S from './store.js';

const $ = (id) => document.getElementById(id);
let profiles = [], matches = [], sel = null, unsub = [];
const byId = (id) => profiles.find((p) => p.id === id);
const opts = (obj, cur) => Object.entries(obj).map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
const initial = (n) => esc((n || '?').trim().split(' ').pop()[0]?.toUpperCase() || '?');
const date = (t) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}
const fail = (e) => { console.error(e); toast('Lỗi: chưa lưu được. Thử lại nhé.'); };

// ---------- Đăng nhập ----------
$('demoBanner').hidden = !S.demo;
S.onUser((u) => {
  unsub.forEach((f) => f?.());
  unsub = [];
  $('login').hidden = !!u;
  $('app').hidden = !u;
  if (!u) return;
  $('who').textContent = u.email || '';
  const denied = (e) => { console.error(e); toast('Tài khoản này chưa có quyền admin (thêm UID vào firestore.rules).'); };
  S.watchProfiles((l) => { profiles = l.sort((a, b) => b.createdAt - a.createdAt); render(); }, denied).then((f) => unsub.push(f));
  S.watchMatches((l) => { matches = l.sort((a, b) => b.createdAt - a.createdAt); render(); }, denied).then((f) => unsub.push(f));
});
$('lf').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('lerr').hidden = true;
  $('lbtn').disabled = true;
  try { await S.login($('email').value.trim(), $('pw').value); }
  catch { $('lerr').textContent = 'Sai email hoặc mật khẩu.'; $('lerr').hidden = false; }
  finally { $('lbtn').disabled = false; }
});
$('out').addEventListener('click', () => S.logout());

// ---------- Tab ----------
function tab(name) {
  const m = name === 'ghep-doi';
  $('tab-ho-so').setAttribute('aria-selected', !m);
  $('tab-ghep-doi').setAttribute('aria-selected', m);
  $('viewProfiles').hidden = m;
  $('viewMatches').hidden = !m;
}
$('tab-ho-so').addEventListener('click', () => { location.hash = 'ho-so'; });
$('tab-ghep-doi').addEventListener('click', () => { location.hash = 'ghep-doi'; });
addEventListener('hashchange', () => tab(location.hash.slice(1)));
tab(location.hash.slice(1));

// ---------- Bộ lọc ----------
$('fGender').insertAdjacentHTML('beforeend', opts(GENDERS));
$('fStatus').insertAdjacentHTML('beforeend', opts(STATUS));
$('fCity').insertAdjacentHTML('beforeend', CITIES.map((c) => `<option>${esc(c)}</option>`).join(''));
$('fGoal').insertAdjacentHTML('beforeend', opts(GOALS));
const filters = () => ({
  q: $('q').value, gender: $('fGender').value, status: $('fStatus').value, city: $('fCity').value, goal: $('fGoal').value,
  ageMin: Number($('fMin').value) || 0, ageMax: Number($('fMax').value) || 0,
});
document.querySelector('.filters').addEventListener('input', () => renderList());

// ---------- Vẽ ----------
function render() {
  const c = (s) => profiles.filter((p) => p.status === s).length;
  $('stats').innerHTML = [
    ['Hồ sơ', profiles.length], ['Mới chưa gọi', c('moi')], ['Đang ghép', c('dang_ghep')],
    ['Cặp đang tìm hiểu', matches.filter((m) => m.status === 'dang_tim_hieu').length], ['Thành đôi', matches.filter((m) => m.status === 'thanh_doi').length],
  ].map(([t, n]) => `<div><b>${n}</b>${t}</div>`).join('');
  renderList();
  renderDetail();
  renderMatches();
}

function line(p) {
  return [GENDERS[p.gender], `${age(p.birthYear)} tuổi`, p.city, p.job].filter(Boolean).map(esc).join(' · ');
}

function renderList() {
  const l = filterProfiles(profiles, filters());
  $('count').textContent = `${l.length} / ${profiles.length} hồ sơ`;
  $('list').innerHTML = l.length ? l.map((p) => `
    <button class="item" data-id="${esc(p.id)}" aria-current="${p.id === sel}">
      <span class="av ${esc(p.gender)}">${initial(p.name)}</span>
      <span><b>${esc(p.name)}</b><span class="sub" style="display:block">${line(p)}</span></span>
      <span class="tag ${esc(p.status)}">${esc(STATUS[p.status] || p.status)}</span>
    </button>`).join('')
    : `<p class="empty">${profiles.length ? 'Không có hồ sơ khớp bộ lọc.' : 'Chưa có hồ sơ nào. Gửi link trang đăng ký cho mọi người nhé.'}</p>`;
}
$('list').addEventListener('click', (e) => {
  const b = e.target.closest('.item');
  if (b) open(b.dataset.id);
});

function open(id) {
  sel = id;
  tab('ho-so');
  renderList();
  renderDetail();
  $('detail').scrollTop = 0;
}

function intro(p) {
  return [
    `${GENDERS[p.gender]}, ${age(p.birthYear)} tuổi, đang sống ở ${p.city}.`,
    p.job && `Nghề nghiệp: ${p.job}.`,
    p.height && `Cao ${p.height} cm.`,
    `${MARITAL[p.marital]}. Mục tiêu: ${GOALS[p.goal]?.toLowerCase()}.`,
    p.interests?.length && `Sở thích: ${p.interests.join(', ')}.`,
    p.about && `Tự giới thiệu: "${p.about}"`,
  ].filter(Boolean).join('\n');
}

function renderDetail() {
  const d = $('detail');
  const p = byId(sel);
  if (!p) { d.hidden = true; return; }
  d.hidden = false;
  const fb = /^https:\/\//.test(p.facebook) ? `<a href="${esc(p.facebook)}" target="_blank" rel="noopener">${esc(p.facebook)}</a>` : esc(p.facebook);
  const sug = suggestions(p, profiles, matches);
  const mine = matches.filter((m) => m.a === p.id || m.b === p.id);
  const focused = document.activeElement?.id;
  const draft = d.dataset.id === p.id ? $('pNote')?.value : undefined;
  d.dataset.id = p.id;
  d.innerHTML = `
    <button class="btn sm back" id="close">← Danh sách</button>
    <header><span class="av ${esc(p.gender)}">${initial(p.name)}</span>
      <div><h2>${esc(p.name)}</h2><p class="mute small">${line(p)} · gửi ngày ${date(p.createdAt)}</p></div></header>
    <div class="acts">
      <a class="btn sm main" href="https://zalo.me/${esc(p.phone)}" target="_blank" rel="noopener">Nhắn Zalo</a>
      <a class="btn sm" href="tel:${esc(p.phone)}">Gọi ${esc(p.phone)}</a>
      <button class="btn sm" id="copyIntro">Chép giới thiệu (không kèm số)</button>
    </div>
    <dl>
      <dt>Năm sinh</dt><dd>${esc(p.birthYear)}</dd>
      <dt>Chiều cao</dt><dd>${p.height ? esc(p.height) + ' cm' : '—'}</dd>
      <dt>Học vấn</dt><dd>${esc(EDU[p.education] || '—')}</dd>
      <dt>Hôn nhân</dt><dd>${esc(MARITAL[p.marital] || '')}</dd>
      <dt>Mục tiêu</dt><dd>${esc(GOALS[p.goal] || '')}</dd>
      <dt>Muốn gặp</dt><dd>${esc(SEEK[p.seekGender] || '')}, ${esc(p.seekAgeMin)}–${esc(p.seekAgeMax)} tuổi${p.seekNear ? ', ưu tiên cùng tỉnh' : ''}</dd>
      <dt>Sở thích</dt><dd>${esc((p.interests || []).join(', ') || '—')}</dd>
      <dt>Facebook</dt><dd>${fb || '—'}</dd>
      <dt>Tiện gọi</dt><dd>${esc(p.contactTime || '—')}</dd>
    </dl>
    ${p.about ? `<p class="about">${esc(p.about)}</p>` : ''}
    <div class="grid2">
      <label class="field"><span>Trạng thái</span><select id="pStatus">${opts(STATUS, p.status)}</select></label>
    </div>
    <label class="field"><span>Ghi chú của ban mai mối</span><textarea id="pNote" placeholder="Đã gọi ngày…, tính cách…, lưu ý…">${esc(p.note || '')}</textarea></label>
    <div class="acts"><button class="btn sm main" id="saveNote">Lưu ghi chú</button><button class="btn sm danger" id="del">Xoá hồ sơ</button></div>
    ${mine.length ? `<div class="sug"><h3>Đã ghép</h3>${mine.map((m) => { const o = byId(m.a === p.id ? m.b : m.a); return `<div class="sg"><b>${esc(o?.name || 'Hồ sơ đã xoá')}</b><span class="tag ${esc(m.status)}">${esc(MATCH_STATUS[m.status])}</span></div>`; }).join('')}</div>` : ''}
    <div class="sug"><h3>Gợi ý ghép đôi</h3>
      ${sug.length ? sug.map((r) => `
        <div class="sg"><span><button class="btn sm" style="border:0;padding:0;min-height:0;background:none" data-open="${esc(r.p.id)}"><b>${esc(r.p.name)}</b></button><span class="mute small" style="display:block">${line(r.p)}</span></span>
          <span><span class="score">${r.score}</span> <button class="btn sm main" data-pair="${esc(r.p.id)}">Ghép</button></span>
          <span class="bar"><i style="width:${r.score}%"></i></span><span class="why">${esc(r.why.join(' · ') || 'Hợp về giới tính, các tiêu chí khác chưa khớp')}</span></div>`).join('')
        : '<p class="mute small">Chưa có hồ sơ nào hợp tiêu chí giới tính hai chiều.</p>'}
    </div>`;
  if (draft !== undefined) $('pNote').value = draft;
  if (focused === 'pNote') { const t = $('pNote'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
}

$('detail').addEventListener('click', async (e) => {
  const p = byId(sel);
  const t = e.target.closest('button');
  if (!t || !p) return;
  if (t.id === 'close') { sel = null; renderList(); renderDetail(); }
  else if (t.dataset.open) open(t.dataset.open);
  else if (t.id === 'copyIntro') {
    try { await navigator.clipboard.writeText(intro(p)); toast('Đã chép phần giới thiệu, dán vào Zalo để gửi.'); }
    catch { toast('Trình duyệt không cho chép, hãy bôi đen để chép tay.'); }
  } else if (t.id === 'saveNote') {
    S.updateProfile(p.id, { note: $('pNote').value.slice(0, 2000) }).then(() => toast('Đã lưu ghi chú.'), fail);
  } else if (t.id === 'del') {
    if (!confirm(`Xoá hẳn hồ sơ của ${p.name}? Không khôi phục được.`)) return;
    sel = null;
    S.removeProfile(p.id).then(() => toast('Đã xoá hồ sơ.'), fail);
  } else if (t.dataset.pair) {
    const o = byId(t.dataset.pair);
    const c = compatibility(p, o);
    t.disabled = true;
    try {
      await S.addMatch({ a: p.id, b: o.id, aName: p.name, bName: o.name, score: c?.score ?? 0, status: 'de_xuat', note: '' });
      for (const x of [p, o]) if (x.status === 'moi' || x.status === 'da_lien_he') await S.updateProfile(x.id, { status: 'dang_ghep' });
      toast(`Đã ghép ${p.name} với ${o.name}.`);
    } catch (err) { fail(err); t.disabled = false; }
  }
});
$('detail').addEventListener('change', (e) => {
  if (e.target.id === 'pStatus') S.updateProfile(sel, { status: e.target.value }).then(() => toast('Đã đổi trạng thái.'), fail);
});

// ---------- Ghép đôi ----------
function renderMatches() {
  const el = $('mlist');
  if (!matches.length) { el.innerHTML = '<p class="empty">Chưa có cặp nào. Mở một hồ sơ và bấm "Ghép" ở phần gợi ý.</p>'; return; }
  const focused = document.activeElement?.dataset?.note;
  el.innerHTML = matches.map((m) => `
    <div class="mrow" data-id="${esc(m.id)}">
      <span class="pair"><button data-open="${esc(m.a)}">${esc(byId(m.a)?.name || m.aName)}</button> ♥ <button data-open="${esc(m.b)}">${esc(byId(m.b)?.name || m.bName)}</button><span class="mute small" style="display:block;font-weight:400">ghép ngày ${date(m.createdAt)}</span></span>
      <span class="score">${esc(m.score)}</span>
      <select data-status aria-label="Trạng thái cặp">${opts(MATCH_STATUS, m.status)}</select>
      <input class="note" data-note="${esc(m.id)}" value="${esc(m.note || '')}" placeholder="Ghi chú, Enter để lưu" aria-label="Ghi chú">
      <button class="btn sm danger" data-del>Bỏ cặp</button>
    </div>`).join('');
  if (focused) el.querySelector(`[data-note="${CSS.escape(focused)}"]`)?.focus();
}
$('mlist').addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]');
  if (o) { location.hash = 'ho-so'; open(o.dataset.open); return; }
  if (e.target.closest('[data-del]')) {
    const id = e.target.closest('.mrow').dataset.id;
    if (confirm('Bỏ cặp ghép này?')) S.removeMatch(id).then(() => toast('Đã bỏ cặp.'), fail);
  }
});
$('mlist').addEventListener('change', (e) => {
  const id = e.target.closest('.mrow')?.dataset.id;
  if (!id) return;
  if (e.target.matches('[data-status]')) {
    const m = matches.find((x) => x.id === id);
    S.updateMatch(id, { status: e.target.value }).then(async () => {
      if (e.target.value === 'thanh_doi') for (const pid of [m.a, m.b]) if (byId(pid)) await S.updateProfile(pid, { status: 'da_co_doi' });
      toast('Đã đổi trạng thái cặp.');
    }, fail);
  } else if (e.target.matches('[data-note]')) {
    S.updateMatch(id, { note: e.target.value.slice(0, 500) }).then(() => toast('Đã lưu ghi chú.'), fail);
  }
});

// ---------- Dữ liệu mẫu (chỉ chế độ thử) ----------
$('seed').addEventListener('click', async () => {
  const names = ['Trần Minh Anh', 'Lê Hoàng Nam', 'Phạm Thu Hà', 'Võ Quốc Bảo', 'Nguyễn Ngọc Lan', 'Đặng Đức Huy', 'Bùi Thảo Vy', 'Hồ Thanh Tùng', 'Mai Khánh Linh', 'Phan Gia Khang', 'Đỗ Mỹ Duyên', 'Trương Văn Long'];
  const jobs = ['Kế toán', 'Kỹ sư phần mềm', 'Giáo viên', 'Kinh doanh', 'Điều dưỡng', 'Thiết kế', 'Ngân hàng', 'Kỹ sư xây dựng'];
  const cities = ['Đà Nẵng', 'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Quảng Nam', 'Huế'];
  const goals = Object.keys(GOALS);
  const y = new Date().getFullYear();
  for (const [i, name] of names.entries()) {
    const nu = i % 2 === 0;
    await S.submitProfile({
      name, gender: nu ? 'nu' : 'nam', birthYear: y - (24 + ((i * 7) % 13)), city: cities[i % cities.length], height: nu ? 155 + (i % 6) * 2 : 168 + (i % 5) * 2,
      job: jobs[i % jobs.length], education: 'dai_hoc', marital: i === 7 ? 'da_ly_hon' : 'doc_than', goal: goals[(i * 2) % 3],
      about: 'Hồ sơ mẫu để thử ứng dụng.', interests: INTERESTS.filter((_, k) => (k + i) % 4 === 0).slice(0, 5),
      seekGender: nu ? 'nam' : 'nu', seekAgeMin: 24, seekAgeMax: 38, seekNear: i % 3 === 0, phone: `09${String(10000000 + i * 1234567).slice(0, 8)}`,
      facebook: '', contactTime: 'Tối sau 19h', consent: true,
    });
  }
  toast('Đã thêm 12 hồ sơ mẫu.');
});
