const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { Review, Booking, Equipment, User } = db;

const isAdmin = (req) => req.user.role === "admin";
const ratingValid = (r) => Number.isInteger(Number(r)) && Number(r) >= 1 && Number(r) <= 5;

const include = [
  { model: User, as: "user", attributes: ["id", "nama"] },
  {
    model: Booking, as: "booking", attributes: ["id", "equipment_id"],
    include: [{ model: Equipment, as: "equipment", attributes: ["nama_alat"] }]
  }
];

function format(r) {
  const { user, booking, ...data } = r.toJSON();
  return {
    ...data,
    nama_pengulas: user?.nama ?? null,
    equipment_id: booking?.equipment_id ?? null,
    nama_alat: booking?.equipment?.nama_alat ?? null
  };
}

function validasi(b) {
  if (!ratingValid(b.rating)) return "Rating harus angka 1 sampai 5.";
  if (!String(b.catatan_kondisi_kembali || "").trim()) return "Catatan kondisi wajib diisi.";
  return null;
}

async function getAllReviews(req, res) {                      // REQ-21, REQ-24
  try {
    const { q, rating, equipment_id } = req.query;
    const where = {};
    if (rating) where.rating = rating;
    if (q) where.catatan_kondisi_kembali = { [Op.iLike]: `%${q}%` };
    if (equipment_id) where["$booking.equipment_id$"] = equipment_id;
    const list = await Review.findAll({ where, include, order: [["created_at", "DESC"], ["id", "DESC"]] });
    return ok(res, list.map(format));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getReviewById(req, res) {
  try {
    const r = await Review.findByPk(req.params.id, { include });
    if (!r) return fail(res, 404, "Ulasan tidak ditemukan.");
    return ok(res, format(r));
  } catch (err) {
    return handleError(res, err);
  }
}

async function createReview(req, res) {                       // REQ-20
  try {
    const salah = validasi(req.body);
    if (salah) return fail(res, 400, salah);
    const b = await Booking.findByPk(req.body.booking_id || 0);
    if (!b || (!isAdmin(req) && b.user_id !== req.user.id)) {
      return fail(res, 404, "Booking tidak ditemukan.");
    }
    if (b.status_booking !== "selesai") return fail(res, 400, "Ulasan hanya untuk sewa yang selesai.");
    if (await Review.findOne({ where: { booking_id: b.id } })) {
      return fail(res, 409, "Booking ini sudah diulas.");
    }
    const r = await Review.create({
      booking_id: b.id,
      user_id: req.user.id,
      rating: Number(req.body.rating),
      catatan_kondisi_kembali: String(req.body.catatan_kondisi_kembali).trim()
    });
    return ok(res, r, "Ulasan tersimpan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateReview(req, res) {                       // REQ-22
  try {
    const r = await Review.findByPk(req.params.id);
    if (!r) return fail(res, 404, "Ulasan tidak ditemukan.");
    if (r.user_id !== req.user.id) return fail(res, 403, "Hanya pembuat ulasan.");
    const salah = validasi(req.body);
    if (salah) return fail(res, 400, salah);
    await r.update({
      rating: Number(req.body.rating),
      catatan_kondisi_kembali: String(req.body.catatan_kondisi_kembali).trim()
    });
    return ok(res, r, "Ulasan diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteReview(req, res) {                       // REQ-23
  try {
    const r = await Review.findByPk(req.params.id);
    if (!r) return fail(res, 404, "Ulasan tidak ditemukan.");
    if (!isAdmin(req) && r.user_id !== req.user.id) return fail(res, 403, "Akses ditolak.");
    await r.destroy();
    return ok(res, null, "Ulasan dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllReviews, getReviewById, createReview, updateReview, deleteReview };
