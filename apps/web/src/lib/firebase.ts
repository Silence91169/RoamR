import { initializeApp } from 'firebase/app'
import { getFirestore, collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

export async function joinWaitlist(email: string, mode = 'solo') {
  const normalised = email.toLowerCase().trim()
  const q = query(collection(db, 'waitlist'), where('email', '==', normalised))
  const existing = await getDocs(q)
  if (!existing.empty) return { message: "You're already on the list! 🎉" }
  await addDoc(collection(db, 'waitlist'), {
    email: normalised,
    mode,
    createdAt: serverTimestamp(),
  })
  return { message: "You're on the list! We'll be in touch soon 🚀" }
}
