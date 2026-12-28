// Jalankan sekali: npm run seed
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./models");

(async () => {
  try {
    await db.sequelize.authenticate();
    await db.sequelize.sync();

    const akun = [
      { nama: "Admin EcoRent", email: "admin@ecorent.local", password: process.env.SEED_ADMIN_PASSWORD || "admin123", role: "admin", no_identitas: "ADM001" },
      { nama: "Member Demo", email: "member@ecorent.local", password: process.env.SEED_MEMBER_PASSWORD || "member123", role: "member", no_identitas: "MBR001" }
    ];
    for (const { password, email, ...data } of akun) {
      const [, dibuat] = await db.User.findOrCreate({
        where: { email },
        defaults: { ...data, password_hash: await bcrypt.hash(password, 10) }
      });
      console.log(dibuat ? `Akun dibuat: ${email} / ${password}` : `Akun sudah ada: ${email}`);
    }

    if ((await db.Category.count()) === 0) {
      await db.Category.bulkCreate([
        { nama: "Tenda & Shelter", deskripsi: "Keringkan sebelum dilipat agar tidak berjamur." },
        { nama: "Peralatan Masak Bebas Sampah", deskripsi: "Gunakan wadah pakai ulang dan bawa pulang sampah." },
        { nama: "Alat Konservasi Tanam", deskripsi: "Bersihkan tanah dari alat setelah dipakai." }
      ]);
      await db.Equipment.bulkCreate([
        { nama_alat: "Tenda Dome 4 Orang", kategori: "Tenda & Shelter", deskripsi: "Tenda double layer", tarif_sewa_per_hari: 35000, kondisi: "Baik" },
        { nama_alat: "Flysheet 3x4 Meter", kategori: "Tenda & Shelter", deskripsi: "Atap tambahan anti air", tarif_sewa_per_hari: 10000, kondisi: "Baik" },
        { nama_alat: "Nesting Set", kategori: "Peralatan Masak Bebas Sampah", deskripsi: "Panci susun camping", tarif_sewa_per_hari: 12000, kondisi: "Baik" },
        { nama_alat: "Sekop Tanam", kategori: "Alat Konservasi Tanam", deskripsi: "Untuk kegiatan penanaman", tarif_sewa_per_hari: 5000, kondisi: "Baik" }
      ]);
      console.log("Kategori dan alat contoh dibuat");
    } else {
      console.log("Data kategori sudah ada, dilewati");
    }
    process.exit(0);
  } catch (err) {
    console.error("Seeding gagal:", err.message);
    process.exit(1);
  }
})();
