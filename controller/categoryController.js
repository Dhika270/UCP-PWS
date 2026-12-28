const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { Category, Equipment } = db;

async function getAllCategories(req, res) {                   // REQ-26, REQ-29
  try {
    const { q } = req.query;
    const where = q ? { nama: { [Op.iLike]: `%${q}%` } } : {};
    return ok(res, await Category.findAll({ where, order: [["nama", "ASC"]] }));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getCategoryById(req, res) {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return fail(res, 404, "Kategori tidak ditemukan.");
    return ok(res, category);
  } catch (err) {
    return handleError(res, err);
  }
}

async function createCategory(req, res) {                     // REQ-25
  try {
    const nama = String(req.body.nama || "").trim();
    if (!nama) return fail(res, 400, "Nama kategori wajib diisi.");
    const category = await Category.create({ nama, deskripsi: req.body.deskripsi || "" });
    return ok(res, category, "Kategori ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateCategory(req, res) {                     // REQ-27
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return fail(res, 404, "Kategori tidak ditemukan.");
    const nama = String(req.body.nama || "").trim();
    if (!nama) return fail(res, 400, "Nama kategori wajib diisi.");

    await db.sequelize.transaction(async (transaction) => {
      const namaLama = category.nama;
      category.nama = nama;
      category.deskripsi = req.body.deskripsi ?? category.deskripsi;
      await category.save({ transaction });
      // alat yang memakai nama lama ikut diperbarui
      await Equipment.update({ kategori: nama }, { where: { kategori: namaLama }, transaction });
    });
    return ok(res, category, "Kategori diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteCategory(req, res) {                     // REQ-28
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return fail(res, 404, "Kategori tidak ditemukan.");
    if ((await Equipment.count({ where: { kategori: category.nama } })) > 0) {
      return fail(res, 409, "Kategori masih dipakai alat.");
    }
    await category.destroy();
    return ok(res, null, "Kategori dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory };
