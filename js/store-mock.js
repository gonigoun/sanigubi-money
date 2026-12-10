// 시험용 저장소: 주소 끝에 ?mock 을 붙이면 Firebase 대신 이 브라우저 안에만 저장합니다.
// ?mock&as=someone@example.com 으로 다른 사람인 척 로그인해 볼 수 있어요.
const KEY = 'sanigubi-mock-v1';
const empty = () => ({ months: {}, photos: {}, admins: {}, requests: {}, user: null });
const load = () => { try { return { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return empty(); } };
const save = s => localStorage.setItem(KEY, JSON.stringify(s));

export async function createStore() {
  const subs = [];
  const emit = () => { const u = load().user; subs.forEach(cb => cb(u)); };
  return {
    mode: 'mock',
    onUser(cb) { subs.push(cb); setTimeout(() => cb(load().user), 0); return () => {}; },
    async signIn() {
      const email = (new URLSearchParams(location.search).get('as') || 'gonigoun@gmail.com').toLowerCase();
      const s = load(); s.user = { uid: 'u-' + email.replace(/[^a-z0-9]/g, ''), email, name: email.split('@')[0], verified: true }; save(s); emit();
    },
    async signOut() { const s = load(); s.user = null; save(s); emit(); },
    async listMonths() { return Object.entries(load().months).map(([id, v]) => ({ id, ...v })); },
    async saveMonth(id, data) { const s = load(); s.months[id] = { ...data, updatedAt: Date.now() }; save(s); },
    async deleteMonth(id) { const s = load(); delete s.months[id]; save(s); },
    async listPhotos(monthId) { return Object.entries(load().photos).filter(([, p]) => p.monthId === monthId).map(([id, p]) => ({ id, ...p })); },
    async addPhoto(p) { const s = load(); const id = 'p' + Date.now() + Math.random().toString(36).slice(2, 6); s.photos[id] = { ...p, createdAt: Date.now() }; save(s); return id; },
    async updatePhoto(id, patch) { const s = load(); Object.assign(s.photos[id], patch); save(s); },
    async deletePhoto(id) { const s = load(); delete s.photos[id]; save(s); },

    async isApprovedAdmin(email) { return !!load().admins[email]; },
    async getMyRequest(uid) { const r = load().requests[uid]; return r ? { id: uid, ...r } : null; },
    async requestAdmin(u, name) { const s = load(); s.requests[u.uid] = { uid: u.uid, email: u.email, name, createdAt: Date.now() }; save(s); },
    async cancelRequest(uid) { const s = load(); delete s.requests[uid]; save(s); },
    async listRequests() { return Object.entries(load().requests).map(([id, r]) => ({ id, ...r })); },
    async listAdmins() { return Object.entries(load().admins).map(([id, a]) => ({ id, ...a })); },
    async approve(req, by) { const s = load(); s.admins[req.email] = { email: req.email, name: req.name || '', approvedAt: Date.now(), approvedBy: by }; delete s.requests[req.uid]; save(s); },
    async reject(uid) { const s = load(); delete s.requests[uid]; save(s); },
    async revoke(email) { const s = load(); delete s.admins[email]; save(s); },
  };
}
