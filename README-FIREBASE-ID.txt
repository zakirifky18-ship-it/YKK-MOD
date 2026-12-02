# YKK | MOD — Firebase Edition

Paket ini mempertahankan tampilan Admin dan Member dari ZIP awal, mengganti LocalStorage dengan Firebase Authentication + Cloud Firestore.

## A. Buat Firebase
1. Buka https://console.firebase.google.com/ dan buat project.
2. Authentication → Get started → Sign-in method → aktifkan Email/Password.
3. Firestore Database → Create database → pilih Production mode.
4. Project settings → Your apps → Add app (Web) → salin konfigurasi SDK.
5. Isi nilai di `firebase-config.js`. Jangan mengirim password Google atau service-account private key ke siapa pun.

## B. Buat akun Admin dan ambil UID
1. Upload/hosting folder ini sementara atau buka `index.html` setelah Firebase config diisi.
2. Dari halaman Member, daftar dengan email dan password khusus Admin. Pendaftaran ini membuat akun Firebase dan dokumen users.
3. Firebase Console → Authentication → Users → klik akun tersebut dan salin UID.
4. Ganti `ISI_UID_ADMIN` pada `firebase-config.js` menjadi UID tadi.
5. Buka Firestore Database → Rules. Ganti `ISI_UID_ADMIN` di `firestore.rules` dengan UID yang sama, lalu Publish.
6. Login di `admin.html` menggunakan email/password akun Admin tadi.
7. Untuk member biasa, daftar dari halaman Member. Jangan bagikan akun Admin.

## C. Firestore collections
Aplikasi membuat dokumen otomatis ketika dibutuhkan:
- `users/{uid}` — profil member.
- `requests/{requestId}` — request APK dan status.
- `apk_catalog/{apkId}` — katalog APK yang dikelola Admin.

## D. Deploy
Upload seluruh isi folder ke GitHub, lalu import repository di Vercel (Framework Preset: Other). Ini situs statis; tidak memerlukan build command. Pastikan file `firebase-config.js`, `firestore.rules`, `db.js`, dan seluruh file HTML/JS ikut ter-upload.
URL member: `/`
URL admin: `/admin.html`

## Keamanan penting
- `firebase-config.js` berisi konfigurasi aplikasi web Firebase, bukan service-account private key. Tetap jangan menambahkan service-account key ke frontend.
- Hak Admin dikunci berdasarkan UID yang dimasukkan di konfigurasi dan Firestore Rules. Mengubah tombol/label di browser tidak memberi hak Admin.
- Rules menolak akses tulis oleh member ke katalog dan perubahan status request.
- Jangan gunakan Rules yang mengizinkan semua orang membaca/menulis database.
- Jangan menaruh file ZIP yang berisi data rahasia atau kredensial di repository publik.

## Catatan
Firebase SDK dimuat dari CDN, jadi perangkat yang membuka situs memerlukan koneksi internet. Setelah Firebase config dan UID Admin diisi, Admin dan Member dapat memakai database online yang sama lintas perangkat.


FITUR TAMBAHAN: LAPORAN BUG
- Member dapat mengirim nama aplikasi, deskripsi bug, dan catatan tambahan.
- Data disimpan di koleksi Firestore: bug_reports.
- Member hanya dapat membaca laporan miliknya sendiri.
- Admin dapat membaca semua laporan, mengubah status (New / In Progress / Resolved), dan menambahkan catatan admin.
- Pastikan rules Firestore terbaru dari file firestore.rules dipublikasikan di Firebase Console.
