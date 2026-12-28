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

async function getBookingById(req, res) {
  try {
    const b = await ambil(req, res);
    if (!b) return;
    return ok(res, format(b));
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateBooking(req, res) {                      // REQ-12
  try {
    const b = await ambil(req, res);
    if (!b) return;
    const { status_booking, tgl_sewa, tgl_kembali, local_handover_photo_path } = req.body;
    const gantiStatus = status_booking && status_booking !== b.status_booking;
    const gantiTanggal =
      (tgl_sewa && tgl_sewa !== b.tgl_sewa) || (tgl_kembali && tgl_kembali !== b.tgl_kembali);

    if (gantiStatus) {
      if (!STATUS.includes(status_booking)) return fail(res, 400, "Status tidak valid.");
      if (!bolehPindah(b.status_booking, status_booking, req.user.role)) {
        return fail(res, 400, `Status ${b.status_booking} ke ${status_booking} tidak diizinkan.`);
      }
    }

    const perubahan = {};
    if (gantiTanggal) {
      if (b.user_id !== req.user.id) return fail(res, 403, "Tanggal hanya bisa diubah penyewa.");
      if (b.status_booking !== "menunggu") return fail(res, 400, "Tanggal hanya bisa diubah sebelum disetujui.");
      const sewa = tgl_sewa || b.tgl_sewa;
      const kembali = tgl_kembali || b.tgl_kembali;
      const salah = cekTanggal(sewa, kembali);
      if (salah) return fail(res, 400, salah);
      const alat = await Equipment.findByPk(b.equipment_id);
      perubahan.tgl_sewa = sewa;
      perubahan.tgl_kembali = kembali;
      perubahan.total_biaya = hitungHari(sewa, kembali) * alat.tarif_sewa_per_hari;
    }
    if (local_handover_photo_path !== undefined) {
      perubahan.local_handover_photo_path = local_handover_photo_path;
    }
    if (gantiStatus) perubahan.status_booking = status_booking;

    const berhasil = await db.sequelize.transaction(async (transaction) => {
      if (gantiStatus && status_booking === "aktif") {
        // hanya berhasil jika alat masih tersedia, sehingga tidak disewa dua orang
        const [jumlah] = await Equipment.update(
          { status_ketersediaan: "disewa" },
          { where: { id: b.equipment_id, status_ketersediaan: "tersedia" }, transaction }
        );
        if (jumlah === 0) return false;
      }
      if (gantiStatus && status_booking === "selesai") {
        await Equipment.update(
          { status_ketersediaan: "tersedia" },
          { where: { id: b.equipment_id, status_ketersediaan: "disewa" }, transaction }
        );
      }
      await b.update(perubahan, { transaction });
      return true;
    });
    if (!berhasil) return fail(res, 409, "Alat sedang tidak tersedia.");

    const hasil = await Booking.findByPk(b.id, { include });
    return ok(res, format(hasil), "Booking diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteBooking(req, res) {                      // REQ-13
  try {
    const b = await ambil(req, res);
    if (!b) return;
    if (!["menunggu", "dibatalkan"].includes(b.status_booking)) {
      return fail(res, 400, "Hanya booking menunggu atau dibatalkan yang bisa dihapus.");
    }
    await b.destroy();
    return ok(res, null, "Booking dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { createBooking, getAllBookings, getBookingById, updateBooking, deleteBooking };
