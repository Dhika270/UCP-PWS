# Deploy EcoRent API ke Vercel

## 1. Upload ke GitHub
Push folder ini ke repository. `.env` sudah diabaikan oleh `.gitignore`.

## 2. Buat project
Di vercel.com/new, import repository tersebut. Express terdeteksi otomatis, jadi
Build Command dan Output Directory dibiarkan kosong. Jika folder ini berada di dalam
repository, atur Root Directory ke `ecorent-api`.

## 3. Database
Di dashboard project: Storage, tambahkan Neon (Postgres), region Singapore.
Pastikan `DATABASE_URL` muncul di Environment Variables.

## 4. Penyimpanan foto
Storage, buat Blob store dengan akses **Public**, lalu hubungkan ke project.

## 5. Environment Variables
Tambahkan `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRE` (1d), `JWT_REFRESH_EXPIRE` (7d).
Buat secret baru yang acak, jalankan dua kali:

    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

## 6. Buat tabel dan data awal (sekali saja, dari komputer)
Vercel tidak menjalankan sinkronisasi tabel. Salin `DATABASE_URL` dari dashboard, lalu:

    npm install
    DATABASE_URL="postgresql://..." SEED_ADMIN_PASSWORD="password-kuat" SEED_MEMBER_PASSWORD="password-lain" npm run seed

PowerShell:

    $env:DATABASE_URL="postgresql://..."
    $env:SEED_ADMIN_PASSWORD="password-kuat"
    $env:SEED_MEMBER_PASSWORD="password-lain"
    npm run seed

## 7. Redeploy
Environment variable baru hanya berlaku setelah redeploy.

## Dokumentasi API
Buka `https://NAMA-PROJECT.vercel.app/api-docs`.

## Tes

    curl -X POST https://NAMA-PROJECT.vercel.app/api/auth/login \
      -H "Content-Type: application/json" \
      -d '{"email":"admin@ecorent.local","password":"password-kuat"}'

## Catatan
- `image_url` di Vercel berupa URL lengkap (`https://...`), di lokal tetap `uploads/...`.
  Aplikasi klien hanya boleh menambahkan base URL jika nilainya tidak diawali `http`.
- Foto lama di folder `uploads/` lokal tidak ikut pindah; unggah ulang lewat API.
- Perubahan struktur tabel: jalankan dari komputer dengan `DB_SYNC_ALTER=true npm start`
  (dan `DATABASE_URL` cloud), lalu hentikan server.
