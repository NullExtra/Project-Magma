// Salinan backend/snapshots/family_forum_sample.json sebagai cadangan saat backend tidak terjangkau.
export const MOCK_FORUM_DATA = {
  "success": true,
  "unverified_disclaimer": "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG",
  "incidents": [
    {
      "incident_id": "ven_1ab9e0cb-575f-490c-b082-2aa1954d4554",
      "hazard_type": "volcano_eruption",
      "title": "Posko Kabar Erupsi G. Semeru (05 Des 2026)",
      "location_name": "Lumajang, Jawa Timur",
      "lat": -8.108,
      "lng": 112.92,
      "occurred_at_iso": "2026-12-05T05:39:00Z",
      "source_endpoint": "/api/v2/volcano/ven/latest",
      "post_counts": {
        "safe": 1,
        "missing": 1,
        "need_help": 1
      }
    },
    {
      "incident_id": "eq_425e2970-1de8-4678-aeaa-f272f1b3d69d",
      "hazard_type": "earthquake",
      "title": "Posko Kabar Gempa Tanimbar M 5.5",
      "location_name": "Kepulauan Tanimbar, Maluku",
      "lat": -7.08,
      "lng": 130.07,
      "occurred_at_iso": "2026-12-07T00:53:11Z",
      "source_endpoint": "/api/v2/earthquake-tsunami/latest",
      "post_counts": {
        "safe": 1,
        "missing": 0,
        "need_help": 0
      }
    }
  ],
  "posts": [
    {
      "post_id": "post_001",
      "incident_id": "ven_1ab9e0cb-575f-490c-b082-2aa1954d4554",
      "client_temp_id": "seed_uuid_001",
      "category": "safe",
      "reporter_name": "Mas Ahmad",
      "person_name": "Keluarga Bpk. Haryono (RT 04)",
      "location_note": "Balai Desa Pronojiwo",
      "vulnerable_tags": [],
      "message": "Alhamdulillah seluruh anggota keluarga sudah tiba aman di pos pengungsian balai desa.",
      "contact_hint": "Posko RT 04 Pronojiwo",
      "created_at_iso": "2026-12-05T06:15:00Z",
      "unverified_disclaimer": "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"
    },
    {
      "post_id": "post_002",
      "incident_id": "ven_1ab9e0cb-575f-490c-b082-2aa1954d4554",
      "client_temp_id": "seed_uuid_002",
      "category": "need_help",
      "reporter_name": "Ibu Sari",
      "person_name": "Mbah Kromo (74 th)",
      "location_note": "Dusun Supiturang RT 02 dekat mushola",
      "vulnerable_tags": [
        "elderly"
      ],
      "message": "Butuh bantuan kendaraan evakuasi karena lansia sulit berjalan dan debu mulai turun.",
      "contact_hint": "HP Ketua RT 02",
      "created_at_iso": "2026-12-05T06:22:00Z",
      "unverified_disclaimer": "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"
    },
    {
      "post_id": "post_003",
      "incident_id": "ven_1ab9e0cb-575f-490c-b082-2aa1954d4554",
      "client_temp_id": "seed_uuid_003",
      "category": "missing",
      "reporter_name": "Rina (Anak)",
      "person_name": "Bpk. Slamet",
      "location_note": "Terakhir berkebun di arah timur dusun",
      "vulnerable_tags": [],
      "message": "Belum bisa dihubungi sejak pukul 12.30 WIB. Bila melihat mohon kabari posko desa.",
      "contact_hint": "Posko Dusun Timur",
      "created_at_iso": "2026-12-05T06:40:00Z",
      "unverified_disclaimer": "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"
    }
  ]
};
