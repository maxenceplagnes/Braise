// Projet Firebase d'Epsilon : connexion Google + synchronisation (Firestore).
// Cette configuration n'est pas secrète (elle est lisible dans toute appli web) :
// ce sont les règles Firestore (fichier firestore.rules) qui protègent les données.
export const firebaseConfig = {
  apiKey: 'AIzaSyCk8V67K17wQUTwySeETokwir9Cxo_8EEQ',
  authDomain: 'braise-4c812.firebaseapp.com',
  projectId: 'braise-4c812',
  storageBucket: 'braise-4c812.firebasestorage.app',
  messagingSenderId: '398036907247',
  appId: '1:398036907247:web:3d5e24d85cf5873977d71a',
};

// App Check (protection contre les robots) : clé de site reCAPTCHA v3, publique elle aussi.
// Vide = désactivé. À remplir après l'avoir créée (voir README, « Protéger le serveur »).
export const appCheckSiteKey = '';
