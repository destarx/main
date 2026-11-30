/* =========================================================
   STAR Carnival — Dinding Tandatangan
   TETAPAN MAJLIS: ubah di fail ini sahaja.
   ========================================================= */
window.SC_CONFIG = {
  // Firebase: guna projek hub (skjb-icthub) daripada ../site-config.js secara automatik.
  // Tukar kepada null untuk MOD UJI (semua tab dalam SATU browser sahaja).
  firebaseConfig: (self.SITE && self.SITE.firebaseReady) ? self.SITE.firebase : null,

  // Nama koleksi Firestore (tukar jika guna untuk majlis lain)
  collection: 'starcarnival_sigs',
  stateDoc: 'starcarnival_state/main',

  event: {
    title: 'STAR Carnival',
    year: '2026',
    subtitle: 'Science · Technology · Engineering · Arts · Maths',
    tagline: 'Cool Jobs',
    date: 'Selasa, 1 Disember 2026',
    venue: 'Dewan Sri Bintang, SK Jalan Bintang'
  },

  vip: {
    prefix: 'Dirasmikan oleh',
    name: 'Encik Jumari',            // ← tukar kepada nama penuh & gelaran VIP
    title: 'Tetamu Kehormat',        // ← tukar kepada jawatan VIP
    photo: 'assets/vip.png'
  },

  reveal: {
    shape: 'star',        // 'star' = bentuk bintang,  atau 'text' = perkataan di bawah
    text: 'STAR',         // digunakan jika shape: 'text'
    minParticles: 240     // bilangan minimum serpihan tandatangan untuk membentuk rupa
  }
};
