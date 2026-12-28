// Alur status booking: { dari: { ke: [role yang boleh] } }  (REQ-12, REQ-13)
const FLOW = {
  menunggu: { aktif: ["admin"], dibatalkan: ["admin", "member"] },
  aktif: { selesai: ["admin"] }
};

function bolehPindah(dari, ke, role) {
  return Boolean(FLOW[dari]?.[ke]?.includes(role));
}

// REQ-10: total = jumlah hari x tarif (sewa dan kembali di hari sama = 1 hari)
function hitungHari(tglSewa, tglKembali) {
  const selisih = (Date.parse(tglKembali) - Date.parse(tglSewa)) / 86400000;
  return Math.max(1, selisih);
}

// Format wajib YYYY-MM-DD dan tanggalnya benar-benar ada
function tanggalValid(t) {
  if (typeof t !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(t);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(t);
}

module.exports = { bolehPindah, hitungHari, tanggalValid };
