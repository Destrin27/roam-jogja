import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID;
const adminEmail = 'destrinrahmadani@gmail.com';

if (!projectId) {
  throw new Error('Set FIREBASE_PROJECT_ID to the intended Firebase project.');
}

const app = initializeApp({
  credential: applicationDefault(),
  projectId,
});
const auth = getAuth(app);
const target = await auth.getUserByEmail(adminEmail);

if (target.email?.toLowerCase() !== adminEmail || !target.emailVerified) {
  throw new Error('The designated admin account must exist and have a verified email.');
}
if (!target.providerData.some((provider) => provider.providerId === 'google.com')) {
  throw new Error('The designated admin account must be linked to Google Sign-In.');
}

await auth.setCustomUserClaims(target.uid, {
  ...target.customClaims,
  admin: true,
});

let pageToken;
do {
  const page = await auth.listUsers(1000, pageToken);
  for (const user of page.users) {
    if (user.uid === target.uid || user.customClaims?.admin !== true) continue;
    const claims = { ...user.customClaims };
    delete claims.admin;
    await auth.setCustomUserClaims(user.uid, claims);
  }
  pageToken = page.pageToken;
} while (pageToken);

console.log(`Admin claim provisioned for verified Google account ${adminEmail} (${target.uid}).`);
