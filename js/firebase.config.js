import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
  import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
  import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js"; 
  const firebaseConfig = {
    apiKey: "AIzaSyBqjpqxEUvu1HSedKow-_gtS25zMqb0aMA",
    authDomain: "craftie-2dab8.firebaseapp.com",
    projectId: "craftie-2dab8",
    storageBucket: "craftie-2dab8.firebasestorage.app",
    messagingSenderId: "198094658377",
    appId: "1:198094658377:web:5b55533cde7350e3f05898",
    measurementId: "G-KXJJTH625G"
  };

  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
  const auth = getAuth(app);
  const db = getFirestore(app);

  export { auth, db }