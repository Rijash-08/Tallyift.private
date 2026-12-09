// Secure admin actions. Runs on Netlify's server; the service account never reaches the browser.
const admin = require('firebase-admin');
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(
  JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '', 'base64').toString('utf8'))) });
const res = (code, body) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return res(405, { error: 'Method not allowed' });
  let me;
  try { me = await admin.auth().verifyIdToken((event.headers.authorization || '').replace(/^Bearer /, ''), true); }
  catch { return res(401, { error: 'Not signed in' }); }
  if (me.admin !== true) return res(403, { error: 'Not an administrator' });
  let body; try { body = JSON.parse(event.body || '{}'); } catch { return res(400, { error: 'Bad request' }); }
  const { action, uid } = body;
  if (!['disable', 'enable', 'delete'].includes(action) || typeof uid !== 'string' || !/^[A-Za-z0-9]{1,128}$/.test(uid))
    return res(400, { error: 'Bad request' });
  if (uid === me.uid) return res(400, { error: 'You cannot change your own admin account here.' });
  const db = admin.firestore(), ref = db.collection('users').doc(uid);
  try {
    let email = '';
    try { email = (await admin.auth().getUser(uid)).email || ''; } catch {}
    if (action === 'delete') {
      await db.recursiveDelete(ref);
      const logins = await db.collection('logins').where('uid', '==', uid).get();
      const w = db.bulkWriter(); logins.docs.forEach(d => w.delete(d.ref)); await w.close();
      await admin.auth().deleteUser(uid).catch(e => { if (e.code !== 'auth/user-not-found') throw e; });
    } else {
      const disabled = action === 'disable';
      await admin.auth().updateUser(uid, { disabled });
      if (disabled) await admin.auth().revokeRefreshTokens(uid);
      await ref.set({ status: disabled ? 'disabled' : 'active' }, { merge: true });
    }
    await db.collection('auditLogs').add({ at: admin.firestore.FieldValue.serverTimestamp(), admin: me.email, adminUid: me.uid, action, targetUid: uid, targetEmail: email });
    return res(200, { ok: true });
  } catch (e) { console.error('admin action failed:', e.code || e.message); return res(500, { error: 'Action failed' }); }
};
