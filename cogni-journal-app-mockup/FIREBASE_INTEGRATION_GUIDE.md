# CogniJournal Firebase Integration Guide

This document outlines all the integration points for connecting the CogniJournal frontend to Firebase backend services.

## Overview

The frontend is built with clear separation of concerns, making Firebase integration straightforward. All integration points are marked with comments: `// Firebase integration point:`

---

## 1. Firebase Setup

### Required Services
- **Firebase Authentication** - User accounts
- **Cloud Firestore** - Data storage
- **Firebase Storage** - Media files (optional)
- **Cloud Functions** - AI processing, Stripe webhooks

### Environment Variables
```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

---

## 2. Authentication Integration

### Files to Modify
- `app/onboarding/signup/page.tsx`
- `app/settings/page.tsx`
- `lib/app-context.tsx` (add auth state)

### Implementation

```typescript
// lib/firebase.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  // ... other config
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### Sign Up Flow
```typescript
// In signup/page.tsx handleSignup()
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const { user } = await createUserWithEmailAndPassword(auth, email, password);
await setDoc(doc(db, "users", user.uid), {
  preferences: state.userPreferences,
  createdAt: serverTimestamp(),
});
```

### OAuth (Google)
```typescript
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const provider = new GoogleAuthProvider();
const { user } = await signInWithPopup(auth, provider);
```

---

## 3. Firestore Data Schema

### Collections Structure

```
users/
  {userId}/
    - email: string
    - preferences: UserPreferences
    - createdAt: timestamp
    - isPremium: boolean
    - subscriptionId?: string
    
    entries/
      {entryId}/
        - content: string
        - timestamp: timestamp
        - mood?: string
        - niche?: NicheType
        - mentorInsights?: string[]
        - tags?: string[]
        - voiceTranscript?: string
        - mediaUrls?: string[]
    
    insights/
      {weekId}/
        - weekOf: timestamp
        - summary: string
        - mentorHighlights: array
        - moodTrend: string
        - topThemes: string[]
        - actionItems: string[]
```

### Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /insights/{insightId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## 4. Journal Entry Integration

### Files to Modify
- `lib/app-context.tsx` - addJournalEntry function
- `app/journal/page.tsx` - handleSave function

### Implementation

```typescript
// In app-context.tsx
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const addJournalEntry = async (entry: Omit<JournalEntry, "id">) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  
  const docRef = await addDoc(
    collection(db, "users", user.uid, "entries"),
    {
      ...entry,
      timestamp: serverTimestamp(),
    }
  );
  
  return docRef.id;
};
```

---

## 5. Voice Transcription Integration

### Option A: Firebase ML + Cloud Speech-to-Text
```typescript
// Cloud Function for transcription
exports.transcribeAudio = functions.storage.object().onFinalize(async (object) => {
  const speechClient = new speech.SpeechClient();
  const audio = { uri: `gs://${object.bucket}/${object.name}` };
  const config = { encoding: 'LINEAR16', languageCode: 'en-US' };
  
  const [response] = await speechClient.recognize({ audio, config });
  const transcript = response.results.map(r => r.alternatives[0].transcript).join('\n');
  
  // Update the journal entry with transcript
  await admin.firestore()
    .doc(`users/${userId}/entries/${entryId}`)
    .update({ voiceTranscript: transcript });
});
```

### Option B: OpenAI Whisper API
```typescript
// Route Handler: app/api/transcribe/route.ts
export async function POST(request: Request) {
  const formData = await request.formData();
  const audioFile = formData.get('audio') as File;
  
  const response = await openai.audio.transcriptions.create({
    file: audioFile,
    model: "whisper-1",
  });
  
  return Response.json({ transcript: response.text });
}
```

---

## 6. AI Mentor Integration

### Cloud Functions for AI Processing

```typescript
// functions/src/mentorInsights.ts
exports.generateMentorInsight = functions.firestore
  .document('users/{userId}/entries/{entryId}')
  .onCreate(async (snap, context) => {
    const entry = snap.data();
    const { userId } = context.params;
    
    // Get user's active mentors
    const userDoc = await admin.firestore().doc(`users/${userId}`).get();
    const { preferences } = userDoc.data();
    
    // Generate insight using OpenAI/Anthropic
    const insight = await generateInsight(entry.content, preferences.primaryMentor);
    
    // Update entry with AI insights
    await snap.ref.update({
      mentorInsights: admin.firestore.FieldValue.arrayUnion(insight)
    });
  });
```

---

## 7. Weekly Insights Generation

### Scheduled Cloud Function

```typescript
// Run every Sunday at midnight
exports.generateWeeklyInsights = functions.pubsub
  .schedule('0 0 * * 0')
  .onRun(async (context) => {
    const usersSnapshot = await admin.firestore().collection('users').get();
    
    for (const userDoc of usersSnapshot.docs) {
      const weekStart = getStartOfWeek();
      const entries = await userDoc.ref
        .collection('entries')
        .where('timestamp', '>=', weekStart)
        .get();
      
      const insight = await analyzeWeeklyEntries(entries.docs);
      
      await userDoc.ref.collection('insights').add({
        weekOf: weekStart,
        ...insight,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  });
```

---

## 8. Stripe Payment Integration

### Environment Variables
```env
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

### Checkout Session Creation

```typescript
// app/api/checkout/route.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  const { userId, priceId } = await request.json();
  
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/home?success=true`,
    cancel_url: `${origin}/premium`,
    client_reference_id: userId,
  });
  
  return Response.json({ sessionId: session.id });
}
```

### Webhook Handler

```typescript
// functions/src/stripeWebhook.ts
exports.stripeWebhook = functions.https.onRequest(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const event = stripe.webhooks.constructEvent(req.rawBody, sig, webhookSecret);
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.client_reference_id;
    
    await admin.firestore().doc(`users/${userId}`).update({
      isPremium: true,
      subscriptionId: session.subscription,
    });
  }
  
  res.json({ received: true });
});
```

---

## 9. Real-time Sync

### Firestore Listeners

```typescript
// In app-context.tsx
useEffect(() => {
  if (!user) return;
  
  const unsubscribe = onSnapshot(
    collection(db, "users", user.uid, "entries"),
    (snapshot) => {
      const entries = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setJournalEntries(entries);
    }
  );
  
  return () => unsubscribe();
}, [user]);
```

---

## 10. Offline Support

### Enable Firestore Offline Persistence

```typescript
// lib/firebase.ts
import { enableIndexedDbPersistence } from 'firebase/firestore';

enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.log('Offline persistence unavailable - multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.log('Browser does not support offline persistence');
  }
});
```

---

## Migration Checklist

- [ ] Set up Firebase project
- [ ] Configure environment variables
- [ ] Initialize Firebase in lib/firebase.ts
- [ ] Update app-context.tsx with Firebase auth state
- [ ] Implement auth in signup/page.tsx
- [ ] Add Firestore writes to journal/page.tsx
- [ ] Create Cloud Functions for AI processing
- [ ] Set up Stripe integration
- [ ] Configure security rules
- [ ] Test offline functionality
- [ ] Set up weekly insights scheduled function

---

## Notes

- All AI processing (mentor insights, weekly analysis) should happen in Cloud Functions to protect API keys
- Consider using Firebase App Check for additional security
- Implement rate limiting for AI API calls
- Use Firestore batched writes for bulk operations
- Consider Firebase Analytics for usage tracking
