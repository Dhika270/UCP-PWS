// REQ-25 s.d. REQ-29: kategori dan panduan ramah lingkungan
module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define("Category", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    deskripsi: { type: DataTypes.TEXT }
  }, {
    tableName: "categories",
    timestamps: false
  });

  return Category;
};
