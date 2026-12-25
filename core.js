// Tơ Hồng — logic dùng chung (không phụ thuộc trình duyệt), test bằng `npm test`.

export const GENDERS = { nam: 'Nam', nu: 'Nữ' };
export const SEEK = { nam: 'Nam', nu: 'Nữ', ca_hai: 'Cả hai' };
export const GOALS = { ket_ban: 'Kết bạn trước', nghiem_tuc: 'Tìm hiểu nghiêm túc', ket_hon: 'Tiến tới hôn nhân' };
export const MARITAL = { doc_than: 'Độc thân', da_ly_hon: 'Đã ly hôn', ly_hon_co_con: 'Đã ly hôn, có con' };
export const EDU = { thpt: 'THPT', cao_dang: 'Cao đẳng / Trung cấp', dai_hoc: 'Đại học', sau_dai_hoc: 'Sau đại học' };
export const STATUS = { moi: 'Mới', da_lien_he: 'Đã liên hệ', dang_ghep: 'Đang ghép', da_co_doi: 'Đã có đôi', tam_an: 'Tạm ẩn' };
export const MATCH_STATUS = { de_xuat: 'Đề xuất', da_gioi_thieu: 'Đã giới thiệu', dang_tim_hieu: 'Đang tìm hiểu', thanh_doi: 'Thành đôi', khong_hop: 'Không hợp' };
export const INTERESTS = ['Du lịch', 'Nấu ăn', 'Cà phê', 'Đọc sách', 'Phim ảnh', 'Âm nhạc', 'Thể thao', 'Gym', 'Chạy bộ', 'Yoga', 'Game', 'Chụp ảnh', 'Thú cưng', 'Mua sắm', 'Làm vườn', 'Công nghệ', 'Kinh doanh', 'Tình nguyện'];
export const CITIES = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ', 'Huế', 'Khánh Hòa', 'Quảng Nam', 'Quảng Ngãi', 'Bình Định', 'Đắk Lắk', 'Lâm Đồng', 'Nghệ An', 'Thanh Hóa', 'Quảng Ninh', 'Bắc Ninh', 'Đồng Nai', 'Bình Dương', 'Bà Rịa - Vũng Tàu', 'Khác'];

export const MIN_AGE = 18;
export const LIMITS = { name: 60, city: 40, job: 60, about: 800, phone: 20, facebook: 120, contactTime: 60, interests: 8 };

export const age = (birthYear, now = new Date()) => now.getFullYear() - birthYear;

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const int = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? n : null; };
export const normPhone = (v) => str(v).replace(/[^\d+]/g, '');

// Chuẩn hoá dữ liệu form và trả về { data, errors }. errors: { tênTrường: 'lời nhắn' }.
export function cleanProfile(raw, now = new Date()) {
  const y = now.getFullYear();
  const d = {
    name: str(raw.name).replace(/\s+/g, ' '),
    gender: str(raw.gender),
    birthYear: int(raw.birthYear),
    city: str(raw.city),
    height: int(raw.height) || 0,
    job: str(raw.job),
    education: str(raw.education),
    marital: str(raw.marital),
    goal: str(raw.goal),
    about: str(raw.about),
    interests: [...new Set((raw.interests || []).filter((i) => INTERESTS.includes(i)))],
    seekGender: str(raw.seekGender),
    seekAgeMin: int(raw.seekAgeMin),
    seekAgeMax: int(raw.seekAgeMax),
    seekNear: raw.seekNear === true || raw.seekNear === 'on',
    phone: normPhone(raw.phone),
    facebook: str(raw.facebook),
    contactTime: str(raw.contactTime),
    consent: raw.consent === true || raw.consent === 'on',
  };
  const e = {};
  if (d.name.length < 2) e.name = 'Nhập họ tên (ít nhất 2 ký tự).';
  else if (d.name.length > LIMITS.name) e.name = `Tối đa ${LIMITS.name} ký tự.`;
  if (!GENDERS[d.gender]) e.gender = 'Chọn giới tính.';
  if (d.birthYear === null || d.birthYear < y - 80) e.birthYear = 'Nhập năm sinh (4 chữ số).';
  else if (d.birthYear > y - MIN_AGE) e.birthYear = `Bạn cần từ ${MIN_AGE} tuổi trở lên.`;
  if (!d.city) e.city = 'Chọn nơi bạn đang sống.';
  else if (d.city.length > LIMITS.city) e.city = `Tối đa ${LIMITS.city} ký tự.`;
  if (d.height && (d.height < 120 || d.height > 220)) e.height = 'Chiều cao từ 120 đến 220 cm.';
  if (d.job.length > LIMITS.job) e.job = `Tối đa ${LIMITS.job} ký tự.`;
  if (d.education && !EDU[d.education]) e.education = 'Chọn lại học vấn.';
  if (!MARITAL[d.marital]) e.marital = 'Chọn tình trạng hôn nhân.';
  if (!GOALS[d.goal]) e.goal = 'Chọn mục tiêu của bạn.';
  if (d.about.length > LIMITS.about) e.about = `Tối đa ${LIMITS.about} ký tự.`;
  if (d.interests.length > LIMITS.interests) e.interests = `Chọn tối đa ${LIMITS.interests} sở thích.`;
  if (!SEEK[d.seekGender]) e.seekGender = 'Chọn người bạn muốn tìm.';
  if (d.seekAgeMin === null || d.seekAgeMax === null || d.seekAgeMin < MIN_AGE || d.seekAgeMax > 80 || d.seekAgeMin > d.seekAgeMax)
    e.seekAge = `Độ tuổi từ ${MIN_AGE} đến 80, "từ" không lớn hơn "đến".`;
  if (!/^\+?\d{9,15}$/.test(d.phone)) e.phone = 'Số điện thoại / Zalo chưa đúng (9–15 chữ số).';
  if (d.facebook.length > LIMITS.facebook) e.facebook = `Tối đa ${LIMITS.facebook} ký tự.`;
  if (d.contactTime.length > LIMITS.contactTime) e.contactTime = `Tối đa ${LIMITS.contactTime} ký tự.`;
  if (!d.consent) e.consent = 'Cần đồng ý để ban mai mối liên hệ và giới thiệu bạn.';
  return { data: d, errors: e };
}

const wants = (seeker, other) => seeker.seekGender === 'ca_hai' || seeker.seekGender === other.gender;
const inRange = (p, a) => a >= p.seekAgeMin && a <= p.seekAgeMax;
const nearRange = (p, a) => a >= p.seekAgeMin - 2 && a <= p.seekAgeMax + 2;

// Điểm hợp nhau 0–100 giữa 2 hồ sơ, hoặc null nếu không thể ghép (cùng người, giới tính không khớp 2 chiều).
export function compatibility(a, b, now = new Date()) {
  if (a === b || (a.id && a.id === b.id)) return null;
  if (!wants(a, b) || !wants(b, a)) return null;
  const why = [];
  let s = 0;
  const ageA = age(a.birthYear, now), ageB = age(b.birthYear, now);
  for (const [p, other] of [[a, ageB], [b, ageA]]) {
    if (inRange(p, other)) s += 15;
    else if (nearRange(p, other)) s += 6;
  }
  if (inRange(a, ageB) && inRange(b, ageA)) why.push('Tuổi hợp cả hai phía');
  else if (s > 0) why.push('Tuổi gần với mong muốn');

  if (a.city === b.city && a.city !== 'Khác') { s += 20; why.push(`Cùng ở ${a.city}`); }
  else if (!a.seekNear && !b.seekNear) s += 10;

  if (a.goal === b.goal) { s += 25; why.push(`Cùng mục tiêu: ${GOALS[a.goal]}`); }
  else if ([a.goal, b.goal].every((g) => g === 'nghiem_tuc' || g === 'ket_hon')) { s += 15; why.push('Mục tiêu gần nhau'); }

  const shared = (a.interests || []).filter((i) => (b.interests || []).includes(i));
  s += Math.min(shared.length, 4) * 5;
  if (shared.length) why.push(`Chung sở thích: ${shared.join(', ')}`);

  return { score: Math.min(100, s), why };
}

// Danh sách gợi ý cho 1 hồ sơ, xếp điểm cao trước. Bỏ hồ sơ đã có đôi / tạm ẩn và cặp đã ghép.
export function suggestions(p, all, matches = [], limit = 8, now = new Date()) {
  const paired = new Set(matches.filter((m) => m.a === p.id || m.b === p.id).map((m) => (m.a === p.id ? m.b : m.a)));
  return all
    .filter((o) => o.id !== p.id && !paired.has(o.id) && o.status !== 'da_co_doi' && o.status !== 'tam_an')
    .map((o) => ({ p: o, ...compatibility(p, o, now) }))
    .filter((r) => r.score !== undefined)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

// Lọc danh sách hồ sơ theo bộ lọc của trang admin.
export function filterProfiles(list, f = {}, now = new Date()) {
  const q = (f.q || '').trim().toLowerCase();
  return list.filter((p) => {
    if (f.gender && p.gender !== f.gender) return false;
    if (f.status && p.status !== f.status) return false;
    if (f.city && p.city !== f.city) return false;
    if (f.goal && p.goal !== f.goal) return false;
    const a = age(p.birthYear, now);
    if (f.ageMin && a < f.ageMin) return false;
    if (f.ageMax && a > f.ageMax) return false;
    if (q && !`${p.name} ${p.phone} ${p.job} ${p.city}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
