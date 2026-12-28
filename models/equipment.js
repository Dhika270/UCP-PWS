// SRS Bagian 6: tabel equipment
module.exports = (sequelize, DataTypes) => {
  const Equipment = sequelize.define("Equipment", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama_alat: { type: DataTypes.STRING(100), allowNull: false },
    kategori: { type: DataTypes.STRING(50), allowNull: false },   // sama dengan categories.nama
    deskripsi: { type: DataTypes.TEXT },
    tarif_sewa_per_hari: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      // PostgreSQL mengirim DECIMAL sebagai teks, ubah menjadi angka
      get() { return Number(this.getDataValue("tarif_sewa_per_hari")); }
    },
    status_ketersediaan: {
      type: DataTypes.ENUM("tersedia", "disewa", "perawatan"),
      allowNull: false,
      defaultValue: "tersedia"
    },
    kondisi: { type: DataTypes.STRING(100), allowNull: false },
    image_url: { type: DataTypes.STRING(255) }
  }, {
    tableName: "equipment",
    timestamps: false
  });

  Equipment.associate = (db) => {
    Equipment.hasMany(db.Booking, { foreignKey: "equipment_id", as: "bookings", onDelete: "RESTRICT" });
  };

  return Equipment;
};
