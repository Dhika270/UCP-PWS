const db = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { User, RefreshToken } = db;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const dataUser = (u) => ({
  id: u.id, nama: u.nama, email: u.email, role: u.role,
  no_identitas: u.no_identitas, local_id_photo_path: u.local_id_photo_path
});

function signAccess(user) {
  return jwt.sign(
    { id: user.id, role: user.role, nama: user.nama },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "15m" }
  );
}

async function register(req, res) {                           // REQ-01
  try {
    const { nama, email, password, no_identitas, role = "member" } = req.body;
    if (!nama || !email || !password || !no_identitas) {
      return fail(res, 400, "Semua field wajib diisi.");
    }
    if (!EMAIL_RE.test(email)) return fail(res, 400, "Format email tidak valid.");
    if (String(password).length < 6) return fail(res, 400, "Password minimal 6 karakter.");
    if (!["admin", "member"].includes(role)) return fail(res, 400, "Role tidak valid.");

    if (await User.findOne({ where: { email } })) {
      return fail(res, 409, "Email sudah terdaftar.");
    }
    const user = await User.create({
      nama: String(nama).trim(),
      email: String(email).trim(),
      no_identitas: String(no_identitas).trim(),
      password_hash: await bcrypt.hash(String(password), 10),
      role
    });
    return ok(res, { id: user.id, email: user.email }, "Registrasi berhasil, silakan login.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function login(req, res) {                              // REQ-02
  try {
    const { email, password } = req.body;
    if (!email || !password) return fail(res, 400, "Email dan password wajib diisi.");

    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
      return fail(res, 401, "Email atau password salah.");
    }

    const refreshToken = jwt.sign(
      { id: user.id, jti: crypto.randomUUID() },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }
    );
    await RefreshToken.create({
      user_id: user.id,
      token_hash: sha(refreshToken),
      expires_at: new Date(jwt.decode(refreshToken).exp * 1000)
    });

    return ok(res, { accessToken: signAccess(user), refreshToken, user: dataUser(user) }, "Login berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function refresh(req, res) {                            // SRS 3.1.2
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return fail(res, 400, "Refresh token wajib diisi.");
    try {
      jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (e) {
      return fail(res, 401, "Refresh token tidak valid.");
    }
    const row = await RefreshToken.findOne({
      where: { token_hash: sha(refreshToken), revoked: false, expires_at: { [Op.gt]: new Date() } },
      include: [{ model: User, as: "user" }]
    });
    if (!row || !row.user) return fail(res, 401, "Sesi berakhir, silakan login ulang.");
    return ok(res, { accessToken: signAccess(row.user) }, "Token diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function logout(req, res) {                             // REQ-04
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.update({ revoked: true }, { where: { token_hash: sha(String(refreshToken)) } });
    }
    return ok(res, null, "Logout berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { register, login, refresh, logout };
