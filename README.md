# Tallyfit: setup guide (beginner friendly)

## Folder structure
```
tallyfit-site/
  index.html              Main app (login first, then analyser)
  admin.html              Owner-only admin dashboard (open at /admin)
  firebase-config.js      YOUR Firebase web config goes here (step 2)
  firestore.rules         Database security rules (step 4)
  netlify.toml            Netlify settings
  package.json            Backend dependency (firebase-admin)
  netlify/functions/admin.js   Secure server function: disable / enable / delete users
  scripts/set-admin.js    One-time script to make YOUR email the admin
```

## Database structure (Firestore)
- `users/{uid}`: uid, name, email, phone, createdAt, lastLogin, loginCount, emailVerified, status, analysisCount, prefs
- `users/{uid}/analyses/{id}`: title, company, match, ats, content, createdAt (no resume text)
- `logins/{id}`: uid, email, at (one per successful sign-in)
- `auditLogs/{id}`: at, admin, action, targetUid, targetEmail (written only by the server)

Passwords are never stored here. Firebase Authentication handles them.

## 1. Create a Firebase project (free Spark plan)
1. Go to https://console.firebase.google.com and click **Add project**.
2. Open **Project settings** (gear icon), then **Your apps**, then the **</>** (Web) icon, and register the app.

## 2. Add your web config
Copy the `firebaseConfig` object and paste it into `firebase-config.js`, replacing `null`.

## 3. Turn on sign-in methods
1. Go to **Build > Authentication > Get started > Sign-in method**.
2. Enable **Email/Password**.
3. Optionally enable **Google**.
4. Under **Templates**, set the sender name for the verification and password-reset emails.
5. Under **Settings > User actions**, keep **Email enumeration protection** on.

## 4. Firestore
1. Go to **Build > Firestore Database > Create database**, choose **production mode** and region `asia-south1`.
2. On the **Rules** tab, paste in `firestore.rules` and click **Publish**.

## 5. Deploy to Netlify
Netlify must install `firebase-admin`, so deploy from Git:
1. Push this folder to a GitHub repo. `.gitignore` keeps keys out of it.
2. In Netlify, choose **Add new site > Import from Git** and pick the repo. Leave the build command empty and set the publish directory to `.`.
3. Create a server key: Firebase **Project settings > Service accounts > Generate new private key** downloads a JSON file. Keep it private.
4. Base64-encode that file:
   - Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("key.json")) | Set-Clipboard`
   - Mac or Linux: `base64 -i key.json | pbcopy`
5. In Netlify, go to **Site configuration > Environment variables** and add `FIREBASE_SERVICE_ACCOUNT_BASE64` with the copied value. Mark it secret, scope it to Functions, then redeploy.

## 6. Authorise your domain
In Firebase, go to **Authentication > Settings > Authorized domains** and add `your-site.netlify.app` and any custom domain.

## 7. Make yourself the admin
1. Sign up on your live site with your personal email and verify it.
2. On your computer, install Node.js 18 or later. Put the key JSON at `scripts/service-account.json`.
3. In the project folder, run:
   ```
   npm install
   node scripts/set-admin.js your-email@example.com
   ```
4. Delete `scripts/service-account.json` afterwards.
5. Open `https://your-site.netlify.app/admin` and sign in.

Users cannot give themselves this role. Only the Admin SDK can set it, and the rules check it on every read.

## 8. Multi-factor authentication for the admin (recommended)
1. Go to **Authentication > Settings** and upgrade to **Identity Platform**. This needs a billing account. The free tier covers 50,000 monthly users, and authenticator-app (TOTP) codes have no SMS cost.
2. Turn on TOTP MFA from Google Cloud Shell. Follow the Firebase guide "TOTP multi-factor authentication" and run its single `curl` command.
3. In `/admin`, click **Set up authenticator MFA** and scan the key into Google Authenticator. Every admin sign-in will then ask for a code.

## Paid features
- SMS phone OTP needs the Blaze plan. It is not used here.
- Everything else runs on the free Spark plan plus Netlify's free tier.

## Notes
- If any page shows a "create index" link in the browser console, click it once.
- Daily and monthly active user counts are based on successful sign-ins.
- Users can delete their own account from Profile. The admin can delete any account from the dashboard. Every admin action is recorded in the audit log.
