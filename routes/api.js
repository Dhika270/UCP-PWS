const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");
const categoryController = require("../controller/categoryController");
const equipmentController = require("../controller/equipmentController");
const bookingController = require("../controller/bookingController");
const reviewController = require("../controller/reviewController");
const userController = require("../controller/userController");
const profileController = require("../controller/profileController");

const auth = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const admin = roleMiddleware("admin");
const member = roleMiddleware("member");

// Auth
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh-token", authController.refresh);
router.post("/auth/logout", authController.logout);

// Kategori: baca = login, ubah = admin
router.get("/categories", auth, categoryController.getAllCategories);
router.get("/categories/:id", auth, categoryController.getCategoryById);
router.post("/categories", auth, admin, categoryController.createCategory);
router.put("/categories/:id", auth, admin, categoryController.updateCategory);
router.delete("/categories/:id", auth, admin, categoryController.deleteCategory);

// Alat: baca = login, ubah = admin
router.get("/equipment", auth, equipmentController.getAllEquipment);
router.get("/equipment/:id", auth, equipmentController.getEquipmentById);
router.post("/equipment", auth, admin, equipmentController.createEquipment);
router.put("/equipment/:id", auth, admin, equipmentController.updateEquipment);
router.post("/equipment/:id/image", auth, admin, upload.single("foto"), equipmentController.uploadImage);
router.delete("/equipment/:id", auth, admin, equipmentController.deleteEquipment);

// Booking: pemilik atau admin
router.post("/bookings", auth, member, bookingController.createBooking);
router.get("/bookings", auth, bookingController.getAllBookings);
router.get("/bookings/:id", auth, bookingController.getBookingById);
router.put("/bookings/:id", auth, bookingController.updateBooking);
router.delete("/bookings/:id", auth, bookingController.deleteBooking);

// Ulasan
router.get("/reviews", auth, reviewController.getAllReviews);
router.get("/reviews/:id", auth, reviewController.getReviewById);
router.post("/reviews", auth, reviewController.createReview);
router.put("/reviews/:id", auth, reviewController.updateReview);
router.delete("/reviews/:id", auth, reviewController.deleteReview);

// Pengguna (admin) dan profil (login)
router.get("/users", auth, admin, userController.getAllUsers);
router.get("/users/:id", auth, admin, userController.getUserById);
router.delete("/users/:id", auth, admin, userController.deleteUser);
router.get("/profile", auth, profileController.getProfile);
router.put("/profile", auth, profileController.updateProfile);

module.exports = router;
