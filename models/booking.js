// SRS Bagian 6: tabel rental_bookings
module.exports = (sequelize, DataTypes) => {
  const Booking = sequelize.define("Booking", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    equipment_id: { type: DataTypes.INTEGER, allowNull: false },
    tgl_sewa: { type: DataTypes.DATEONLY, allowNull: false },
    tgl_kembali: { type: DataTypes.DATEONLY, allowNull: false },
    total_biaya: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      // PostgreSQL mengirim DECIMAL sebagai teks, ubah menjadi angka
      get() { return Number(this.getDataValue("total_biaya")); }
    },
    status_booking: {
      type: DataTypes.ENUM("menunggu", "aktif", "selesai", "dibatalkan"),
      allowNull: false,
      defaultValue: "menunggu"
    },
    local_handover_photo_path: { type: DataTypes.STRING(255) }
  }, {
    tableName: "rental_bookings",
    timestamps: false
  });

  Booking.associate = (db) => {
    Booking.belongsTo(db.User, { foreignKey: "user_id", as: "user", onDelete: "RESTRICT" });
    Booking.belongsTo(db.Equipment, { foreignKey: "equipment_id", as: "equipment", onDelete: "RESTRICT" });
    Booking.hasOne(db.Review, { foreignKey: "booking_id", as: "review", onDelete: "RESTRICT" });
  };

  return Booking;
};
