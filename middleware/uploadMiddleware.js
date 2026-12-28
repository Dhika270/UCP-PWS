// Unggah foto alat (equipment.image_url): JPG/PNG, maksimal 2 MB
const multer = require("multer");

// File ditahan di memori, lalu disimpan oleh utils/storage.js
const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (["image/jpeg", "image/png"].includes(file.mimetype)) {
            return cb(null, true);
        }
        const err = new Error("File harus JPG atau PNG");
        err.status = 400;
        cb(err);
    },
});

module.exports = upload;
