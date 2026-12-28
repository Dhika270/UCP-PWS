// Penyimpanan foto: Vercel Blob jika dikonfigurasi, selain itu folder uploads/ (lokal)
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { put, del } = require("@vercel/blob");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const pakaiBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

// Mengembalikan nilai untuk kolom equipment.image_url
async function simpanFoto(file) {
  const ext = file.mimetype === "image/png" ? ".png" : ".jpg";
  const nama = `alat_${Date.now()}_${crypto.randomBytes(4).toString("hex")}${ext}`;

  if (pakaiBlob()) {
    const blob = await put(`uploads/${nama}`, file.buffer, {
      access: "public",
      contentType: file.mimetype
    });
    return blob.url; // URL lengkap https://...
  }
  if (process.env.VERCEL) {
    throw new Error("Vercel Blob belum terhubung ke project ini.");
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, nama), file.buffer);
  return `uploads/${nama}`;
}

// Gagal menghapus foto lama tidak boleh menggagalkan request
async function hapusFoto(url) {
  if (!url) return;
  try {
    if (/^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(url)) {
      await del(url);
    } else if (url.startsWith("uploads/") && !process.env.VERCEL) {
      await fs.unlink(path.join(UPLOAD_DIR, path.basename(url)));
    }
  } catch (err) {
    console.error("Gagal menghapus foto:", err.message);
  }
}

module.exports = { simpanFoto, hapusFoto };
