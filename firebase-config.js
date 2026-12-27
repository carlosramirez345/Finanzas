// Configuración de Firebase para Mango con Chile · Finanzas
// 1. Crea un proyecto en https://console.firebase.google.com/
// 2. Activa Authentication (Google) y Cloud Firestore.
// 3. Copia aquí el objeto firebaseConfig de tu app web.
export const firebaseConfig = {

const firebaseConfig = {
  apiKey: "AIzaSyAjBvMN_IwOkNzVp-7_l0i_okpqSnztGtA",
  authDomain: "finanzas-26227.firebaseapp.com",
  projectId: "finanzas-26227",
  storageBucket: "finanzas-26227.firebasestorage.app",
  messagingSenderId: "1064990959681",
  appId: "1:1064990959681:web:0b713b7f3587447704bec0",
  measurementId: "G-9L933D0PYS"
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
