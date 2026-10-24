/**
 * OLIRAA Admin Claim Assignment Script
 * 
 * Usage:
 * 1. Download your Firebase service account private key JSON from:
 *    Firebase Console -> Project Settings -> Service accounts -> Generate new private key
 * 2. Save it in the project root as `serviceAccountKey.json` (do not commit to Git!)
 * 3. Run:
 *    node scripts/set-admin.js <admin-email>
 * 
 * Example:
 *    node scripts/set-admin.js admin@oliraa.com
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const email = process.argv[2];
const password = process.argv[3];

if (!email) {
  console.error('\x1b[31mError: Please provide the target user email address.\x1b[0m');
  console.log('Usage: node scripts/set-admin.js <user-email> [password]');
  process.exit(1);
}

const serviceAccountPath = path.resolve(__dirname, '../serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('\x1b[31mError: serviceAccountKey.json not found in project root.\x1b[0m');
  console.log('\nPlease ensure serviceAccountKey.json is placed in the project root.');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

const app = initializeApp({
  credential: cert(serviceAccount),
});

const auth = getAuth(app);
const db = getFirestore(app);

async function setAdminClaim(targetEmail, targetPassword) {
  try {
    console.log(`\x1b[34mLocating Firebase Auth user for email: ${targetEmail}...\x1b[0m`);
    let user;
    try {
      user = await auth.getUserByEmail(targetEmail);
      console.log(`Found existing user: ${user.uid} (${user.email})`);
    } catch (notFoundError) {
      if (notFoundError.code === 'auth/user-not-found') {
        if (targetPassword) {
          console.log(`User not found. Creating new admin user account with provided password...`);
          user = await auth.createUser({
            email: targetEmail,
            password: targetPassword,
            displayName: 'Oliraa Admin',
            emailVerified: true
          });
          console.log(`Created user: ${user.uid} (${user.email})`);
        } else {
          console.error(`\x1b[31mUser "${targetEmail}" does not exist in Firebase Authentication yet.\x1b[0m`);
          console.log(`\nYou can either:`);
          console.log(`1. Create the admin user account directly by running:`);
          console.log(`   \x1b[32mnode scripts/set-admin.js ${targetEmail} <your_password>\x1b[0m`);
          console.log(`2. Or register at http://localhost:5173/signup first, then re-run this script.`);
          process.exit(1);
        }
      } else {
        throw notFoundError;
      }
    }
    
    // Set custom user claims
    await auth.setCustomUserClaims(user.uid, {
      role: 'admin',
      admin: true
    });

    // Also update their Firestore user profile document
    const userDocRef = db.collection('users').doc(user.uid);
    const userDoc = await userDocRef.get();
    
    if (userDoc.exists) {
      await userDocRef.update({
        role: 'admin',
        updatedAt: FieldValue.serverTimestamp()
      });
      console.log('Updated user profile role in Firestore.');
    } else {
      await userDocRef.set({
        uid: user.uid,
        email: targetEmail,
        fullName: 'Oliraa Admin',
        role: 'admin',
        status: 'active',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
      console.log('Created user profile document in Firestore with role: admin.');
    }

    console.log(`\n\x1b[32m✔ SUCCESS: User ${targetEmail} is set up with 'admin' role!\x1b[0m`);
    console.log(`You can now log in at: \x1b[36mhttp://localhost:5173/admin/login\x1b[0m`);
    process.exit(0);
  } catch (error) {
    console.error('\x1b[31mFailed to set admin claim:\x1b[0m', error.message || error);
    process.exit(1);
  }
}

setAdminClaim(email, password);
