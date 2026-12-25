import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanProfile, compatibility, suggestions, filterProfiles, esc } from '../core.js';

const NOW = new Date('2026-12-25T10:00:00+07:00');
const base = {
  name: '  Trần   Minh Anh ', gender: 'nu', birthYear: '1996', city: 'Đà Nẵng', height: '', job: 'Kế toán', education: 'dai_hoc',
  marital: 'doc_than', goal: 'nghiem_tuc', about: '', interests: ['Du lịch', 'Nấu ăn', 'Hack'], seekGender: 'nam',
  seekAgeMin: '27', seekAgeMax: '36', seekNear: true, phone: '0901 234-567', facebook: '', contactTime: '', consent: true,
};
const P = (o) => ({ ...cleanProfile({ ...base, ...o }, NOW).data, status: 'moi', ...o.extra });

test('cleanProfile chuẩn hoá và hợp lệ', () => {
  const { data, errors } = cleanProfile(base, NOW);
  assert.deepEqual(errors, {});
  assert.equal(data.name, 'Trần Minh Anh');
  assert.equal(data.birthYear, 1996);
  assert.equal(data.phone, '0901234567');
  assert.deepEqual(data.interests, ['Du lịch', 'Nấu ăn']);
  assert.equal(data.height, 0);
});

test('cleanProfile báo lỗi', () => {
  const { errors } = cleanProfile({ ...base, name: 'A', birthYear: '2010', phone: '123', consent: false, seekAgeMin: '40', seekAgeMax: '30', gender: 'x', height: '90' }, NOW);
  assert.deepEqual(Object.keys(errors).sort(), ['birthYear', 'consent', 'gender', 'height', 'name', 'phone', 'seekAge']);
  assert.ok(cleanProfile({ ...base, birthYear: '2009' }, NOW).errors.birthYear.includes('18'), 'sinh 2009 chưa đủ 18 trong năm 2026');
  assert.equal(cleanProfile({ ...base, birthYear: '2008' }, NOW).errors.birthYear, undefined);
});

test('compatibility cần khớp giới tính hai chiều', () => {
  const a = P({ extra: { id: 'a' } });
  const b = P({ gender: 'nam', seekGender: 'nu', birthYear: '1993', seekAgeMin: '24', seekAgeMax: '32', extra: { id: 'b' } });
  const c = P({ gender: 'nam', seekGender: 'nam', extra: { id: 'c' } });
  assert.equal(compatibility(a, c, NOW), null);
  assert.equal(compatibility(a, a, NOW), null);
  const r = compatibility(a, b, NOW);
  // tuổi 15+15, cùng thành phố 20, cùng mục tiêu 25, chung 2 sở thích 10
  assert.equal(r.score, 85);
  assert.ok(r.why.includes('Cùng ở Đà Nẵng'));
});

test('compatibility: tuổi lệch nhẹ và mục tiêu gần', () => {
  const a = P({ extra: { id: 'a' } });
  const b = P({ gender: 'nam', seekGender: 'ca_hai', birthYear: '1988', city: 'Huế', goal: 'ket_hon', interests: [], seekAgeMin: '25', seekAgeMax: '35', extra: { id: 'b' } });
  // b 38 tuổi: ngoài khoảng a (27–36) nhưng trong ±2 → 6; a 30 tuổi trong khoảng b → 15; khác tỉnh, a ưu tiên gần → 0; mục tiêu gần 15
  assert.equal(compatibility(a, b, NOW).score, 36);
});

test('suggestions bỏ cặp đã ghép và hồ sơ đã có đôi', () => {
  const a = P({ extra: { id: 'a' } });
  const men = ['b', 'c', 'd'].map((id, i) => P({ gender: 'nam', seekGender: 'nu', birthYear: String(1990 + i), seekAgeMin: '24', seekAgeMax: '34', extra: { id } }));
  men[2].status = 'da_co_doi';
  const s = suggestions(a, [a, ...men], [{ a: 'a', b: 'b' }], 8, NOW);
  assert.deepEqual(s.map((r) => r.p.id), ['c']);
});

test('filterProfiles', () => {
  const l = [P({ extra: { id: 1 } }), P({ gender: 'nam', name: 'Lê Nam', city: 'Huế', birthYear: '1985', extra: { id: 2, status: 'dang_ghep' } })];
  assert.equal(filterProfiles(l, { gender: 'nam' }, NOW).length, 1);
  assert.equal(filterProfiles(l, { ageMin: 35 }, NOW)[0].id, 2);
  assert.equal(filterProfiles(l, { q: 'minh' }, NOW)[0].id, 1);
  assert.equal(filterProfiles(l, { status: 'dang_ghep', city: 'Huế' }, NOW).length, 1);
});

test('esc', () => assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;'));
