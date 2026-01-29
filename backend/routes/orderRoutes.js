import express from "express";
import { 
    checkout, 
    getMyOrders, 
    getOrderDetail, 
    getAllOrders,
    updateOrderStatus
} from "../controllers/orderController.js";
import { verifyToken, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// =================================================================
// 1. ROUTE SPESIFIK (WAJIB DITARUH PALING ATAS)
// =================================================================
// Agar tidak dianggap sebagai ":id"

// Endpoint User melihat pesanan sendiri
router.get("/my-orders", verifyToken, getMyOrders); 

// Endpoint User membuat pesanan baru
router.post("/checkout", verifyToken, checkout); 


// =================================================================
// 2. ROUTE ROOT (ADMIN)
// =================================================================

// Endpoint Admin melihat SEMUA pesanan
// PERBAIKAN: Tambahkan verifyToken & adminOnly agar data aman!
router.get("/", verifyToken, adminOnly, getAllOrders); 


// =================================================================
// 3. ROUTE DINAMIS / ID (WAJIB DITARUH PALING BAWAH)
// =================================================================
// Route ini menangkap apa saja yang ada di belakang slash (ex: /orders/123)

// Endpoint melihat detail pesanan (Bisa User pemilik / Admin)
// Pastikan di controller getOrderDetail ada validasi kepemilikan
router.get("/:id", verifyToken, getOrderDetail); 

// Endpoint Admin update status pesanan
router.put("/:id", verifyToken, adminOnly, updateOrderStatus);

export default router;