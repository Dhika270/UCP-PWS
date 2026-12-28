const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { bolehPindah, hitungHari, tanggalValid } = require("../utils/statusFlow");
const { Booking, User, Equipment, Review } = db;

const isAdmin = (req) => req.user.role === "admin";
const STATUS = ["menunggu", "aktif", "selesai", "dibatalkan"];

const include = [
  { model: User, as: "user", attributes: ["id", "nama"] },
  { model: Equipment, as: "equipment", attributes: ["id", "nama_alat", "image_url"] },
  { model: Review, as: "review", attributes: ["id"] }
];

// JSON datar supaya mudah dibaca aplikasi Android
function format(b) {
  const { user, equipment, review, ...data } = b.toJSON();
  return {
    ...data,
    nama_penyewa: user?.nama ?? null,
    nama_alat: equipment?.nama_alat ?? null,
    image_url: equipment?.image_url ?? null,
    sudah_diulas: Boolean(review)
  };
}

function cekTanggal(sewa, kembali) {                          // SRS 5.2
  if (!tanggalValid(sewa) || !tanggalValid(kembali)) return "Tanggal wajib berformat YYYY-MM-DD.";
  if (kembali < sewa) return "Tanggal kembali tidak boleh sebelum tanggal sewa.";
  return null;
}

// Hanya pemilik atau Admin
async function ambil(req, res) {
  const b = await Booking.findByPk(req.params.id, { include });
  if (!b || (!isAdmin(req) && b.user_id !== req.user.id)) {
    fail(res, 404, "Booking tidak ditemukan.");
    return null;
  }
  return b;
}

async function createBooking(req, res) {                      // REQ-10
  try {
    const { equipment_id, tgl_sewa, tgl_kembali } = req.body;
    const salah = cekTanggal(tgl_sewa, tgl_kembali);
    if (salah) return fail(res, 400, salah);

    const alat = await Equipment.findByPk(equipment_id || 0);
    if (!alat) return fail(res, 404, "Alat tidak ditemukan.");
    if (alat.status_ketersediaan !== "tersedia") return fail(res, 409, "Alat sedang tidak tersedia.");

    const baru = await Booking.create({
      user_id: req.user.id,
      equipment_id: alat.id,
      tgl_sewa,
      tgl_kembali,
      total_biaya: hitungHari(tgl_sewa, tgl_kembali) * alat.tarif_sewa_per_hari   // dihitung server
    });
    const hasil = await Booking.findByPk(baru.id, { include });
    return ok(res, format(hasil), "Pengajuan sewa dibuat.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function getAllBookings(req, res) {                     // REQ-11, REQ-14
  try {
    const { q, status } = req.query;
    const where = {};
    if (!isAdmin(req)) where.user_id = req.user.id;
    if (status) where.status_booking = status;
    if (q) {
      where[Op.or] = [
        { "$user.nama$": { [Op.iLike]: `%${q}%` } },
        { "$equipment.nama_alat$": { [Op.iLike]: `%${q}%` } },
        // kolom ENUM harus diubah ke teks dulu agar bisa dicari dengan ILIKE
        db.sequelize.where(
          db.sequelize.cast(db.sequelize.col("Booking.status_booking"), "text"),
          { [Op.iLike]: `%${q}%` }
        )
      ];
    }
    const list = await Booking.findAll({ where, include, order: [["id", "DESC"]] });
    return ok(res, list.map(format));
  } catch (err) {
    return handleError(res, err);
  }
}
