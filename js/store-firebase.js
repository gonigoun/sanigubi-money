// 실제 저장소: Firebase (Google 로그인 + Firestore)
const V = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${V}/`;

export async function createStore(config) {
  const { initializeApp } = await import(base + 'firebase-app.js');
  const A = await import(base + 'firebase-auth.js');
  const F = await import(base + 'firebase-firestore.js');
  const app = initializeApp(config);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);

  const months = F.collection(db, 'months');
  const photos = F.collection(db, 'photos');
  const admins = F.collection(db, 'admins');           // 승인된 관리자 (문서 id = 이메일)
  const requests = F.collection(db, 'adminRequests');  // 관리자 신청 (문서 id = 신청자 uid)
  const snapList = s => s.docs.map(d => ({ id: d.id, ...d.data() }));

  return {
    mode: 'firebase',
    onUser(cb) {
      A.getRedirectResult(auth).catch(() => {});
      return A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: (u.email || '').toLowerCase(), name: u.displayName || '', verified: u.emailVerified } : null));
    },
    async signIn() {
      const p = new A.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      try { await A.signInWithPopup(auth, p); }
      catch (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return A.signInWithRedirect(auth, p);
        if (e && e.code === 'auth/popup-closed-by-user') return;
        throw e;
      }
    },
    signOut() { return A.signOut(auth); },

    async listMonths() { return snapList(await F.getDocs(months)); },
    async saveMonth(id, data) { await F.setDoc(F.doc(months, id), { ...data, updatedAt: Date.now() }); },
    async deleteMonth(id) { await F.deleteDoc(F.doc(months, id)); },

    async listPhotos(monthId) { return snapList(await F.getDocs(F.query(photos, F.where('monthId', '==', monthId)))); },
    async addPhoto(p) { const r = await F.addDoc(photos, { ...p, createdAt: Date.now() }); return r.id; },
    async updatePhoto(id, patch) { await F.updateDoc(F.doc(photos, id), patch); },
    async deletePhoto(id) { await F.deleteDoc(F.doc(photos, id)); },

    // ----- 관리자 신청·승인 -----
    async isApprovedAdmin(email) { try { return (await F.getDoc(F.doc(admins, email))).exists(); } catch { return false; } },
    async getMyRequest(uid) { try { const d = await F.getDoc(F.doc(requests, uid)); return d.exists() ? { id: d.id, ...d.data() } : null; } catch { return null; } },
    async requestAdmin(u, name) { await F.setDoc(F.doc(requests, u.uid), { uid: u.uid, email: u.email, name, createdAt: Date.now() }); },
    async cancelRequest(uid) { await F.deleteDoc(F.doc(requests, uid)); },
    async listRequests() { return snapList(await F.getDocs(requests)); },
    async listAdmins() { return snapList(await F.getDocs(admins)); },
    async approve(req, by) {
      await F.setDoc(F.doc(admins, req.email), { email: req.email, name: req.name || '', approvedAt: Date.now(), approvedBy: by });
      await F.deleteDoc(F.doc(requests, req.uid));
    },
    async reject(uid) { await F.deleteDoc(F.doc(requests, uid)); },
    async revoke(email) { await F.deleteDoc(F.doc(admins, email)); },
  };
}
