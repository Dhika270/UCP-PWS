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

