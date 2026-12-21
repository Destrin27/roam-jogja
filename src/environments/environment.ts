
export const environment = {
  production: false,

  // Routing perjalanan menggunakan OSRM
  routingBaseUrl: 'https://router.project-osrm.org/route/v1/driving',

  // Pencarian lokasi menggunakan Geoapify
  geocodingBaseUrl: 'https://api.geoapify.com/v1/geocode/search',
  geocodingApiKey: '4ee14564107b4107961fdb799df4ed7e',

  // Konfigurasi Firebase
  firebaseConfig: {
    apiKey: "AIzaSyB4nErSC4k1rNJCalNPWxeFIf01QDIX2gI",
    authDomain: "responsi-pgpbl-b2b38.firebaseapp.com",
    projectId: "responsi-pgpbl-b2b38",
    storageBucket: "responsi-pgpbl-b2b38.firebasestorage.app",
    messagingSenderId: "502390405196",
    appId: "1:502390405196:web:4103c4cd59ecdc3bd1dce9",

    // Isi jika Realtime Database berada di region selain us-central1
    // databaseURL: "https://responsi-pgpbl-b2b38-default-rtdb.asia-southeast1.firebasedatabase.app",
  },
};
