// SRS Bagian 6: tabel users
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.ENUM("admin", "member"), allowNull: false, defaultValue: "member" },
    no_identitas: { type: DataTypes.STRING(30), allowNull: false },
    local_id_photo_path: { type: DataTypes.STRING(255) }   // path file di HP, bukan di server
  }, {
    tableName: "users",
    createdAt: "created_at",
    updatedAt: false
  });

  User.associate = (db) => {
    User.hasMany(db.Booking, { foreignKey: "user_id", as: "bookings", onDelete: "RESTRICT" });
    User.hasMany(db.Review, { foreignKey: "user_id", as: "reviews", onDelete: "RESTRICT" });
    User.hasMany(db.RefreshToken, { foreignKey: "user_id", as: "refresh_tokens", onDelete: "CASCADE" });
  };

  return User;
};
