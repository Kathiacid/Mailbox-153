import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Pega aquí la configuración de tu NUEVO proyecto de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBYBtUnZhjM86anj0Eb2Lwnbi1uO5wJOQ4",
  authDomain: "mailbox153-736f2.firebaseapp.com",
  projectId: "mailbox153-736f2",
  storageBucket: "mailbox153-736f2.firebasestorage.app",
  messagingSenderId: "602526715066",
  appId: "1:602526715066:web:8ed2b96b40944b79560683"
};

// Inicializa Firebase y exporta la base de datos para usarla en app.js y dashboard.js
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);