// Dokumentasi API: /api-docs (Swagger UI) dan /api-docs.json (spesifikasi OpenAPI)
// Aset Swagger UI diambil dari CDN karena express.static() diabaikan di Vercel.
const router = require("express").Router();

const str = { type: "string" };
const int = { type: "integer" };
const num = { type: "number" };
const tgl = { type: "string", format: "date", example: "2027-01-10" };
const statusAlat = { type: "string", enum: ["tersedia", "disewa", "perawatan"] };
const statusBooking = { type: "string", enum: ["menunggu", "aktif", "selesai", "dibatalkan"] };

const body = (properties, required = [], type = "application/json") => ({
  required: true,
  content: { [type]: { schema: { type: "object", properties, required } } }
});
const query = (name, schema = str) => ({ in: "query", name, schema });
const idParam = { in: "path", name: "id", required: true, schema: int };

// publik: true = tanpa token
function op(tag, summary, { publik, params = [], requestBody, sukses = 200 } = {}) {
  return {
    tags: [tag],
    summary,
    ...(publik ? { security: [] } : {}),
    ...(params.length ? { parameters: params } : {}),
    ...(requestBody ? { requestBody } : {}),
    responses: {
      [sukses]: { description: "Berhasil: { success, message, data }" },
      400: { description: "Permintaan tidak valid" },
      ...(publik ? {} : {
        401: { description: "Token tidak ada atau kedaluwarsa" },
        403: { description: "Akses ditolak" }
      })
    }
  };
}

const kategori = body({ nama: str, deskripsi: str }, ["nama"]);
const alat = body({
  nama_alat: str, kategori: { ...str, description: "Nama kategori yang sudah terdaftar" },
  tarif_sewa_per_hari: num, kondisi: str, deskripsi: str,
  status_ketersediaan: statusAlat, image_url: str
}, ["nama_alat", "kategori", "tarif_sewa_per_hari", "kondisi"]);
const ulasan = { rating: { ...int, minimum: 1, maximum: 5 }, catatan_kondisi_kembali: str };
const refresh = body({ refreshToken: str }, ["refreshToken"]);

const spec = {
  openapi: "3.0.3",
  info: {
    title: "EcoRent API",
    version: "1.0.0",
    description: "Login dulu lewat /auth/login, salin accessToken, lalu klik tombol Authorize."
  },
  servers: [{ url: "/api" }],
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } },
  security: [{ bearerAuth: [] }],
  paths: {
    "/auth/register": { post: op("Auth", "Registrasi", { publik: true, sukses: 201, requestBody: body({
      nama: str, email: { ...str, format: "email" }, password: { ...str, minLength: 6 },
      no_identitas: str, role: { type: "string", enum: ["member", "admin"], default: "member" }
    }, ["nama", "email", "password", "no_identitas"]) }) },
    "/auth/login": { post: op("Auth", "Login", { publik: true, requestBody: body(
      { email: { ...str, format: "email" }, password: str }, ["email", "password"]) }) },
    "/auth/refresh-token": { post: op("Auth", "Perbarui access token", { publik: true, requestBody: refresh }) },
    "/auth/logout": { post: op("Auth", "Logout", { publik: true, requestBody: refresh }) },

    "/categories": {
      get: op("Kategori", "Daftar kategori", { params: [query("q")] }),
      post: op("Kategori", "Tambah kategori (admin)", { requestBody: kategori, sukses: 201 })
    },
    "/categories/{id}": {
      get: op("Kategori", "Detail kategori", { params: [idParam] }),
      put: op("Kategori", "Ubah kategori (admin)", { params: [idParam], requestBody: kategori }),
      delete: op("Kategori", "Hapus kategori (admin)", { params: [idParam] })
    },

    "/equipment": {
      get: op("Alat", "Daftar alat", { params: [query("q"), query("kategori"), query("status", statusAlat)] }),
      post: op("Alat", "Tambah alat (admin)", { requestBody: alat, sukses: 201 })
    },
    "/equipment/{id}": {
      get: op("Alat", "Detail alat dan ulasannya", { params: [idParam] }),
      put: op("Alat", "Ubah alat (admin)", { params: [idParam], requestBody: alat }),
      delete: op("Alat", "Hapus alat (admin)", { params: [idParam] })
    },
    "/equipment/{id}/image": {
      post: op("Alat", "Unggah foto JPG/PNG maks. 2 MB (admin)", { params: [idParam], requestBody: body(
        { foto: { type: "string", format: "binary" } }, ["foto"], "multipart/form-data") })
    },

    "/bookings": {
      get: op("Booking", "Daftar booking (member hanya miliknya)", { params: [query("q"), query("status", statusBooking)] }),
      post: op("Booking", "Ajukan sewa (member)", { sukses: 201, requestBody: body(
        { equipment_id: int, tgl_sewa: tgl, tgl_kembali: tgl }, ["equipment_id", "tgl_sewa", "tgl_kembali"]) })
    },
    "/bookings/{id}": {
      get: op("Booking", "Detail booking", { params: [idParam] }),
      put: op("Booking", "Ubah status atau tanggal", { params: [idParam], requestBody: body({
        status_booking: statusBooking, tgl_sewa: tgl, tgl_kembali: tgl, local_handover_photo_path: str }) }),
      delete: op("Booking", "Hapus booking", { params: [idParam] })
    },

    "/reviews": {
      get: op("Ulasan", "Daftar ulasan", { params: [query("q"), query("rating", int), query("equipment_id", int)] }),
      post: op("Ulasan", "Tulis ulasan untuk sewa selesai", { sukses: 201, requestBody: body(
        { booking_id: int, ...ulasan }, ["booking_id", "rating", "catatan_kondisi_kembali"]) })
    },
    "/reviews/{id}": {
      get: op("Ulasan", "Detail ulasan", { params: [idParam] }),
      put: op("Ulasan", "Ubah ulasan (pembuatnya)", { params: [idParam], requestBody: body(
        ulasan, ["rating", "catatan_kondisi_kembali"]) }),
      delete: op("Ulasan", "Hapus ulasan", { params: [idParam] })
    },

    "/users": { get: op("Pengguna", "Daftar pengguna (admin)", { params: [query("q")] }) },
    "/users/{id}": {
      get: op("Pengguna", "Detail pengguna (admin)", { params: [idParam] }),
      delete: op("Pengguna", "Hapus pengguna (admin)", { params: [idParam] })
    },
    "/profile": {
      get: op("Profil", "Profil saya"),
      put: op("Profil", "Ubah profil", { requestBody: body({
        nama: str, no_identitas: str, local_id_photo_path: str, password_lama: str, password_baru: str
      }, ["nama", "no_identitas"]) })
    }
  }
};

const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14";
const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>EcoRent API Docs</title>
  <link rel="stylesheet" href="${CDN}/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${CDN}/swagger-ui-bundle.js"></script>
  <script>SwaggerUIBundle({ url: "/api-docs.json", dom_id: "#swagger-ui", persistAuthorization: true });</script>
</body>
</html>`;

router.get("/", (req, res) => res.redirect("/api-docs"));
router.get("/api-docs", (req, res) => res.type("html").send(html));
router.get("/api-docs.json", (req, res) => res.json(spec));

module.exports = router;
