import express from "express";
import { registerAdmin, loginAdmin } from "../controllers/adminController.js";
import { getAnalytics } from "../controllers/analyticsController.js";
import { verifyToken, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// --- ZONA PUBLIC ---
router.post("/register", registerAdmin);
router.post("/login", loginAdmin);

// --- BATAS PENJAGAAN (Middleware) ---
router.use(verifyToken, adminOnly);

// --- ZONA PROTECTED ---
router.get("/analytics", getAnalytics); // Endpoint baru

export default router;