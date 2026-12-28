// Format respons seragam: { success, message, data }
function ok(res, data = null, message = "OK", code = 200) {
  return res.status(code).json({ success: true, message, data });
}

function fail(res, code, message) {
  return res.status(code).json({ success: false, message });
}

function handleError(res, err) {
  if (err.name === "SequelizeUniqueConstraintError") {
    return fail(res, 409, "Data sudah ada (duplikat)");
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return fail(res, 409, "Data masih dipakai data lain");
  }
  // 22P02 = teks tidak cocok dengan tipe kolom (mis. id "abc" atau status yang tidak ada)
  if (err.original?.code === "22P02") {
    return fail(res, 400, "Format data tidak valid");
  }
  console.error(err);
  return fail(res, 500, "Terjadi kesalahan server");
}

module.exports = { ok, fail, handleError };
