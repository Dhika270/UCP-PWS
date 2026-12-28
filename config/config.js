require("dotenv").config();

// Di Vercel pakai DATABASE_URL (Neon/Supabase), di lokal boleh tetap pakai DB_*
let url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (url) {
  // sslmode di URL akan menimpa dialectOptions.ssl di bawah, jadi dibuang
  const u = new URL(url);
  u.searchParams.delete("sslmode");
  url = u.toString();
}
const isLocal = !url || /@(localhost|127\.0\.0\.1)[:/]/.test(url);

const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED === "true";

const common = {
  dialect: "postgres",
  dialectModule: require("pg"), // wajib eksplisit agar pg ikut ter-bundle di Vercel
  logging: false,
  // kecil saja: setiap instance serverless punya pool sendiri
  pool: { max: 3, min: 0, idle: 5000, acquire: 30000 },
  dialectOptions: isLocal
    ? {}
    : { ssl: { require: true, rejectUnauthorized } }
};

const base = url
  ? { ...common, url }
  : {
      ...common,
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT
    };

module.exports = {
  development: base,
  production: base
};