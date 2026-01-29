import express from "express";
import { addToCart, getCart, updateCartQty, deleteCartItem } from "../controllers/cartController.js";
import { verifyToken } from "../middleware/authMiddleware.js"; // Pastikan path ini benar

const router = express.Router();

// Semua route di bawah ini TERKUNCI (Harus Login)
router.post("/", verifyToken, addToCart);       // Tambah
router.get("/", verifyToken, getCart);          // Lihat
router.put("/:id", verifyToken, updateCartQty); // Ubah Qty
router.delete("/:id", verifyToken, deleteCartItem); // Hapus

export default router;