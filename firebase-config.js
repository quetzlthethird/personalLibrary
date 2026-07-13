// =========================================================
// Firebase project configuration.
// Get these values from:
// Firebase Console -> Project Settings -> General -> Your apps -> SDK setup and config
//
// This file is imported by app.js. Keep it separate so it's easy to
// swap between environments (e.g. a dev project vs a prod project)
// without touching app.js.
//
// Note: these values are NOT secret in the way an API key for a paid
// service is -- they identify your Firebase project to the browser,
// but they don't grant access by themselves. Real access control is
// enforced by your Firestore security rules, not by hiding this file.
// =========================================================

export const firebaseConfig = {
  apiKey: "AIzaSyBytSBtizqNCQxkkhSE19oCVXbjYZ8Skyo",
  authDomain: "library-5a0d3.firebaseapp.com",
  projectId: "library-5a0d3",
  storageBucket: "library-5a0d3.firebasestorage.app",
  messagingSenderId: "956612692832",
  appId: "1:956612692832:web:11b976c42d96d54febec05",
  measurementId: "G-XTHXNGR13B"
};

export const isFirebaseConfigured =
  !!firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";
