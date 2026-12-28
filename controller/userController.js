const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { User, Booking, Review } = db;

const ATTR = ["id", "nama", "email", "role", "no_identitas", "local_id_photo_path", "created_at"];

async function getAllUsers(req, res) {                        // REQ-16, REQ-19
  try {
    const { q } = req.query;
    const where = {};
    if (q) {
      where[Op.or] = [
        { nama: { [Op.iLike]: `%${q}%` } },
        { no_identitas: { [Op.iLike]: `%${q}%` } }
      ];
    }
    return ok(res, await User.findAll({ where, attributes: ATTR, order: [["nama", "ASC"]] }));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getUserById(req, res) {
  try {
    const user = await User.findByPk(req.params.id, { attributes: ATTR });
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    return ok(res, user);
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteUser(req, res) {                         // REQ-18
  try {
    if (Number(req.params.id) === req.user.id) return fail(res, 400, "Tidak bisa menghapus akun sendiri.");
    const user = await User.findByPk(req.params.id);
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    const dipakai =
      (await Booking.count({ where: { user_id: user.id } })) +
      (await Review.count({ where: { user_id: user.id } }));
    if (dipakai > 0) return fail(res, 409, "Pengguna sudah memiliki riwayat booking atau ulasan.");
    await user.destroy();
    return ok(res, null, "Pengguna dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllUsers, getUserById, deleteUser };
