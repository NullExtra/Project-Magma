import { useEffect, useState } from "react";
import { OFFLINE_PACK_UPDATED_EVENT, read_latest_offline_pack } from "./offline_db.js";
import { MOCK_OFFLINE_PACK } from "./mock_offline_pack.js";

// Membaca paket offline terbaru dari IndexedDB; bila kosong memakai paket contoh (mock).
export function use_offline_pack() {
  const [pack_state, set_pack_state] = useState({
    pack: MOCK_OFFLINE_PACK,
    is_mock: true
  });

  useEffect(() => {
    let is_active = true;
    const refresh_pack = () => {
      read_latest_offline_pack().then((stored_pack) => {
        if (is_active && stored_pack) {
          set_pack_state({ pack: stored_pack, is_mock: false });
        }
      });
    };
    refresh_pack();
    window.addEventListener(OFFLINE_PACK_UPDATED_EVENT, refresh_pack);
    return () => {
      is_active = false;
      window.removeEventListener(OFFLINE_PACK_UPDATED_EVENT, refresh_pack);
    };
  }, []);

  return pack_state;
}
