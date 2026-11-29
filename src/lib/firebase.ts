import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export async function signInWithGooglePopup(emailHint?: string) {
  googleAuthProvider.setCustomParameters({
    prompt: 'select_account',
    ...(emailHint ? { login_hint: emailHint.trim() } : {})
  });
  const credential = await signInWithPopup(auth, googleAuthProvider);
  const idToken = await credential.user.getIdToken();
  return { firebaseUser: credential.user, idToken };
}

export async function signOutFirebase() {
  await signOut(auth);
}
