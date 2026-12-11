# MAGMA API Credentials (Template)

Simpan kredensial MAGMA **hanya di environment variable server-side**. Jangan commit nilai rahasia ke repository.

## Environment Variables

```env
MAGMA_APP_ID=
MAGMA_SECRET_KEY=
MAGMA_API_BASE_URL=https://magma.vsi.esdm.go.id
```

## Catatan Keamanan

- Satu tim hanya memiliki satu pasang kredensial. Jangan bagikan ke pihak luar tim.
- Login dan seluruh permintaan API wajib dari sisi server (backend).
- Jangan simpan `MAGMA_SECRET_KEY` di kode sumber, repositori publik, maupun aplikasi sisi klien.
- Login dibatasi 1 permintaan per jam per kredensial. Simpan token dan gunakan kembali.
- Terapkan cache; dilarang polling dengan interval kurang dari 3 detik.
- Jika kredensial terbuka ke publik/hilang/disalahgunakan, segera lapor ke panitia melalui kanal resmi.
- Kredensial berlaku sampai 14 Desember 2026 pukul 07.00 WIB (sesuai informasi panitia).

## Referensi

- Dokumentasi API: https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW
