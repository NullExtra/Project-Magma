# Panduan Onboarding & Kontribusi Tim — GENTING (Project-Magma)

Panduan ini disusun khusus untuk **4 anggota tim (`Heru`, `Yurradin`, `Amirul`, `Basir`)** agar dapat langsung mulai bekerja paralel dalam sprint **2 hari** tanpa konflik Git dan tanpa kebocoran kredensial.

---

## 1. Prasyarat Software Lokal
- **Git** (`>= 2.40`)
- **Python** (`>= 3.11`)
- **Node.js** (`>= 20 LTS`) & `npm`
- **Editor pilihan masing-masing** (konfigurasi lokal editor sudah otomatis diabaikan oleh `.gitignore`, pastikan membaca `.editorconfig`).

---

## 2. Langkah Setup Pertama Setelah `git clone`

```bash
# 1. Clone repositori
git clone https://github.com/NullExtra/Project-Magma.git
cd Project-Magma

# 2. Ambil semua branch terbaru lalu masuk ke branch Anda masing-masing
git fetch --all
git checkout heru       # Heru
# atau:
git checkout yurradin   # Yurradin
git checkout amirul     # Amirul
git checkout basir      # Basir

# 3. Salin template environment (BIARKAN DATA_MODE=mock saat mulai dev!)
# Linux / macOS / Git Bash:
cp .env.example .env
# Windows PowerShell:
Copy-Item .env.example .env
```

---

## 3. Pengelolaan Kredensial Live (`PVMBG_APP_ID` & `PVMBG_SECRET_KEY`)
- Kredensial tim dipegang secara privat oleh **Heru** dan **dilarang dibagikan ke luar tim** atau di-paste ke grup publik/GitHub.
- Selama mengembangkan UI peta, komponen Mode GENTING, atau analitik, tetap gunakan `DATA_MODE=mock` agar kuota **5.000 req/hari** dan limit **1 login/jam** tidak terbuang.
- Jika perlu mengetes `DATA_MODE=live`, minta kredensial via jalur privat terenkripsi dan masukkan hanya ke file `.env` lokal (yang sudah diblokir `.gitignore`).

---

## 4. Aturan Kerja Paralel (Strict Modular Ownership)

1. Baca pembagian tugas Hari 1 & Hari 2 pada [USER_STORIES.md](USER_STORIES.md).
2. Kerjakan kode hanya di dalam direktori fitur Anda sesuai [CODING_STANDARDS.md](CODING_STANDARDS.md):
   - **Heru (`heru`):** `backend/app/core/`, `backend/app/modules/{magma,external_geo,offline_pack,family_forum}/`, `backend/snapshots/`
   - **Yurradin (`yurradin`):** `frontend/src/features/{map_view,offline_engine}/`, `frontend/public/`
   - **Amirul (`amirul`):** `frontend/src/features/{genting_mode,family_forum,community_share,family_tracker}/`, `frontend/src/shared_ui/`
   - **Basir (`basir`):** `backend/app/modules/{analytics,fact_check}/`, `frontend/src/features/{analytics_view,fact_check}/`, `scripts/`, `docs/OPEN_SOURCE_AUDIT.md`
3. Gunakan skema JSON `snake_case` yang terkunci di [docs/CONTRACTS.md](docs/CONTRACTS.md) sebagai acuan integrasi.

---

## 5. Alur Harian Git: `Branch Anggota → PR ke dev → Merge ke main`

**DILARANG melakukan `git push` langsung ke `main` maupun `dev`.**

```bash
# Sinkronkan branch Anda dengan pembaruan tim di dev
git checkout dev
git pull origin dev
git checkout <nama_branch_anda>
git merge dev

# Commit pekerjaan (gunakan Conventional Commits)
git add -A
git commit -m "feat(map_view): integrate 7 pmbgi WMS layers with legend drawer"
git push origin <nama_branch_anda>
```

Setelah push:
1. Buka Pull Request di GitHub dari `<nama_branch_anda>` ke **`dev`**.
2. Pastikan seluruh checklist di [ATURAN.md](ATURAN.md) terpenuhi (nol secret, `snake_case` rapi, berjalan di `DATA_MODE=mock`, tidak menambah paket terlarang).
3. Pada akhir Hari 1 (Checkpoint Integrasi) dan akhir Hari 2 (Rilis Demo), PR dari **`dev` → `main`** di-review dan di-merge setelah seluruh pengujian lulus.
