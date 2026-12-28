const db = require("../models");
const bcrypt = require("bcrypt");
const { ok, fail, handleError } = require("../utils/response");
const User = db.User;

const ATTR = ["id", "nama", "email", "role", "no_identitas", "local_id_photo_path"];

async function getProfile(req, res) {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ATTR });
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    return ok(res, user);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateProfile(req, res) {                      // REQ-17
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    const { nama, no_identitas, local_id_photo_path, password_lama, password_baru } = req.body;
    if (!nama || !no_identitas) return fail(res, 400, "Nama dan nomor identitas wajib diisi.");
    if (password_baru) {
      if (!password_lama || !(await bcrypt.compare(String(password_lama), user.password_hash))) {
        return fail(res, 400, "Password lama salah.");
      }
      if (String(password_baru).length < 6) return fail(res, 400, "Password baru minimal 6 karakter.");
      user.password_hash = await bcrypt.hash(String(password_baru), 10);
    }
    user.nama = String(nama).trim();
    user.no_identitas = String(no_identitas).trim();
    // kirim null atau "" jika foto lokal dihapus (REQ-18)
    if (local_id_photo_path !== undefined) user.local_id_photo_path = local_id_photo_path || null;
    await user.save();
    return ok(res, null, "Profil diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getProfile, updateProfile };
