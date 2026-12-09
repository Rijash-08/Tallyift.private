// Grants the admin role (custom claim) to ONE email. Run on your own computer only:
//   node scripts/set-admin.js you@example.com
// Needs scripts/service-account.json (Firebase > Project settings > Service accounts > Generate new private key).
// Never upload or commit that file.
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(require('./service-account.json')) });
const email = process.argv[2];
if (!email) { console.error('Usage: node scripts/set-admin.js you@example.com'); process.exit(1); }
admin.auth().getUserByEmail(email)
  .then(u => admin.auth().setCustomUserClaims(u.uid, { ...(u.customClaims || {}), admin: true }))
  .then(() => { console.log('Admin role granted to', email, '- sign out and sign in again.'); process.exit(0); })
  .catch(e => { console.error(e.message); process.exit(1); });
