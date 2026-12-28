// Pemeriksaan role di server (SRS 5.3)
const roleMiddleware = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "Akses ditolak.",
        });
    }
    next();
};

module.exports = roleMiddleware;
