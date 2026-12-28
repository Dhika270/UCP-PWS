const fs = require("fs");
const path = require("path");
const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { Equipment, Category, Booking, Review, User } = db;

const STATUS = ["tersedia", "disewa", "perawatan"];

async function validasi(b) {                                  // REQ-06
  if (!b.nama_alat || !b.kategori || !b.kondisi) return "Nama alat, kategori, dan kondisi wajib diisi.";
  const tarif = Number(b.tarif_sewa_per_hari);
  if (!Number.isFinite(tarif) || tarif <= 0) return "Tarif sewa harus angka lebih dari 0.";
  if (b.status_ketersediaan && !STATUS.includes(b.status_ketersediaan)) return "Status tidak valid.";
  if (!(await Category.findOne({ where: { nama: b.kategori } }))) return "Kategori belum terdaftar.";
  return null;
}

function ambilField(b) {
  const data = {
    nama_alat: String(b.nama_alat).trim(),
    kategori: b.kategori,
    tarif_sewa_per_hari: b.tarif_sewa_per_hari,
    kondisi: b.kondisi
  };
  for (const f of ["deskripsi", "status_ketersediaan", "image_url"]) {
    if (b[f] !== undefined) data[f] = b[f];
  }
  return data;
}

function hapusFoto(url) {
  if (url && url.startsWith("uploads/")) {
    fs.unlink(path.join(__dirname, "..", "uploads", path.basename(url)), () => {});
  }
}

async function getAllEquipment(req, res) {                    // REQ-05, REQ-09
  try {
    const { q, kategori, status } = req.query;
    const where = {};
    if (kategori) where.kategori = kategori;
    if (status) where.status_ketersediaan = status;
    if (q) {
      where[Op.or] = [
        { nama_alat: { [Op.iLike]: `%${q}%` } },
        { kategori: { [Op.iLike]: `%${q}%` } }
      ];
    }
    return ok(res, await Equipment.findAll({ where, order: [["nama_alat", "ASC"]] }));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getEquipmentById(req, res) {                   // REQ-21: detail + ulasan
  try {
    const alat = await Equipment.findByPk(req.params.id);
    if (!alat) return fail(res, 404, "Alat tidak ditemukan.");
    const reviews = await Review.findAll({
      include: [
        { model: Booking, as: "booking", where: { equipment_id: alat.id }, attributes: [] },
        { model: User, as: "user", attributes: ["id", "nama"] }
      ],
      order: [["created_at", "DESC"]]
    });
    return ok(res, { ...alat.toJSON(), reviews });
  } catch (err) {
    return handleError(res, err);
  }
}

async function createEquipment(req, res) {                    // REQ-06
  try {
    const salah = await validasi(req.body);
    if (salah) return fail(res, 400, salah);
    const alat = await Equipment.create(ambilField(req.body));
    return ok(res, alat, "Alat ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateEquipment(req, res) {                    // REQ-07
  try {
    const alat = await Equipment.findByPk(req.params.id);
    if (!alat) return fail(res, 404, "Alat tidak ditemukan.");
    const salah = await validasi(req.body);
    if (salah) return fail(res, 400, salah);
    await alat.update(ambilField(req.body));
    return ok(res, alat, "Alat diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function uploadImage(req, res) {
  try {
    if (!req.file) return fail(res, 400, "File foto wajib diunggah.");
    const alat = await Equipment.findByPk(req.params.id);
    if (!alat) {
      hapusFoto("uploads/" + req.file.filename);
      return fail(res, 404, "Alat tidak ditemukan.");
    }
    hapusFoto(alat.image_url);
    await alat.update({ image_url: "uploads/" + req.file.filename });
    return ok(res, { image_url: alat.image_url }, "Foto tersimpan.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteEquipment(req, res) {                    // REQ-08
  try {
    const alat = await Equipment.findByPk(req.params.id);
    if (!alat) return fail(res, 404, "Alat tidak ditemukan.");
    if ((await Booking.count({ where: { equipment_id: alat.id } })) > 0) {
      return fail(res, 409, "Alat tidak bisa dihapus karena punya riwayat booking.");
    }
    await alat.destroy();
    hapusFoto(alat.image_url);
    return ok(res, null, "Alat dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  getAllEquipment, getEquipmentById, createEquipment,
  updateEquipment, uploadImage, deleteEquipment
};
