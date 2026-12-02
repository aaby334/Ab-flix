# Glassflix — Website Streaming Film (Vercel + Google Drive)

Tema iOS liquid glass, sumber film dari link Google Drive, semua bisa diatur lewat panel admin di `/admin`.

## Cara deploy (±5 menit)

1. **Upload proyek ke GitHub** (atau jalankan `vercel` dari folder ini).
2. **Import di Vercel** → Framework Preset: **Other**. Tidak perlu build command.
3. **Hubungkan database**: Project → *Storage* / *Marketplace* → tambah **Upstash Redis** (paket gratis cukup). Variabel `KV_REST_API_URL` dan `KV_REST_API_TOKEN` akan terisi otomatis.
4. **Environment Variables** → tambahkan:
   - `ADMIN_PASSWORD` = password admin kamu (wajib)
   - `ADMIN_SECRET` = string acak panjang (opsional, disarankan)
5. **Redeploy**, lalu buka `https://domainmu.vercel.app/admin`.

Tanpa langkah 3, situs tetap tampil dengan data contoh, tetapi perubahan dari admin tidak bisa disimpan.

## Menambah film dari Google Drive

1. Upload video ke Google Drive.
2. Klik kanan → **Bagikan** → akses umum: **Siapa saja yang memiliki link**.
3. Salin link, tempel di admin pada kolom *Link Google Drive*. ID file dikenali otomatis; klik **Pratinjau video** untuk mengetes.

## Yang bisa diatur dari admin

- Tambah / ubah / hapus film, sembunyikan (draf), pilih film utama di hero
- Judul, deskripsi, tahun, rating usia, durasi, genre (otomatis jadi baris kategori), poster, backdrop
- Nama situs, tagline, warna aksen, pengumuman, footer

## Catatan penting

- Pemutar memakai embed Google Drive (`/preview`). Video besar bisa tertahan pemeriksaan virus Google atau terkena batas kuota unduhan harian Drive. Untuk trafik tinggi, pertimbangkan penyimpanan video khusus.
- Format video yang paling lancar: MP4 (H.264/AAC). Drive butuh waktu memproses video baru sebelum bisa diputar.
- Gunakan hanya film yang kamu punya hak untuk menayangkannya.
- Struktur: `public/` (halaman statis), `api/` (fungsi serverless), `lib/` (database & autentikasi).
