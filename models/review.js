// SRS Bagian 6: tabel equipment_reviews (1 booking = 1 ulasan)
module.exports = (sequelize, DataTypes) => {
  const Review = sequelize.define("Review", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    rating: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
    catatan_kondisi_kembali: { type: DataTypes.TEXT, allowNull: false }
  }, {
    tableName: "equipment_reviews",
    createdAt: "created_at",
    updatedAt: false
  });

  Review.associate = (db) => {
    Review.belongsTo(db.Booking, { foreignKey: "booking_id", as: "booking", onDelete: "RESTRICT" });
    Review.belongsTo(db.User, { foreignKey: "user_id", as: "user", onDelete: "RESTRICT" });
  };

  return Review;
};
