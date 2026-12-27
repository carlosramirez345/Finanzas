# Mango con Chile · Finanzas

Aplicación web minimalista con estética Liquid Glass para administrar **finanzas personales** y **finanzas de la agencia Mango con Chile** (con fondo de reserva ajustable y reparto 50/50 entre Carlos y Miguel).

## Archivos incluidos
- `index.html`: Estructura principal con selector entre Mis Finanzas y Mango con Chile.
- `styles.css`: Estilos minimalistas con paleta `#531B24`, `#6A2931`, `#C6B7A2`, `#E7D8C3` y `#F3ECE2`.
- `app.js`: Lógica de cálculos, guardado local automático (`localStorage`), exportación JSON y sincronización con Firebase.
- `firebase-config.js`: Credenciales de Firebase y lista de correos autorizados.
- `firestore.rules`: Reglas de seguridad para separar datos personales de los datos compartidos de la agencia.
- `manifest.json`: Configuración PWA para instalarla en celular o tablet.
- `vercel.json`: Configuración lista para desplegar en Vercel.

## Cómo usarla ahora mismo (Modo Local)
Abre `index.html` con un servidor local (por ejemplo, la extensión **Live Server** en VS Code o `npx serve .`). Todo se guarda automáticamente en tu navegador.

## Cómo conectar Firebase y subir a Vercel
1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Activa **Authentication → Sign-in method → Google**.
3. Crea una base de datos en **Cloud Firestore** y pega el contenido de `firestore.rules` en la pestaña **Reglas** (actualizando el correo de Miguel).
4. En **Configuración del proyecto → Tus apps (Web)** copia tu `firebaseConfig` y pégalo en `firebase-config.js`.
5. Sube todos los archivos a un repositorio de GitHub e impórtalo en **Vercel**.
6. En Firebase (**Authentication → Settings → Authorized domains**), agrega tu dominio de Vercel (`tu-app.vercel.app`) para que funcione el inicio de sesión con Google.
