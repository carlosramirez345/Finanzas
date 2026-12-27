// Configuración de Firebase para Mango con Chile · Finanzas
// 1. Crea un proyecto en https://console.firebase.google.com/
// 2. Activa Authentication (Google) y Cloud Firestore.
// 3. Copia aquí el objeto firebaseConfig de tu app web.

export const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_PROYECTO.firebaseapp.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_PROYECTO.firebasestorage.app",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};

// Correos autorizados para ver y editar el módulo de la agencia Mango con Chile
export const AGENCY_ALLOWED_EMAILS = [
  "carlos.ramirez.55046@gmail.com",
  "miguel.loera@ejemplo.com"
];

export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith("TU_") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith("TU_")
  );
}
