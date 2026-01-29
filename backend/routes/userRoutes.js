import express from "express";
import {
  getUsers,
  registerUser,
  loginUser,
  getMyProfile,
  updateProfile,
  updateAddress,
  getUserById,
  deleteUser
} from "../controllers/userController.js";
// 1. Import adminOnly di sini
import { verifyToken, adminOnly } from "../middleware/authMiddleware.js"; 

const router = express.Router();

// 2. Pasang verifyToken DAN adminOnly di sini
// Urutan: Cek Login dulu -> Baru cek apakah dia Admin -> Baru jalankan controller
router.get("/", verifyToken, adminOnly, getUsers); 

router.post("/register", registerUser); 
router.post("/login", loginUser);       
router.get("/profile", verifyToken, getMyProfile);
router.put("/profile", verifyToken, updateProfile); 
router.put("/address", verifyToken, updateAddress);
router.get('/:id', verifyToken, adminOnly, getUserById);
router.put('/:id', verifyToken, adminOnly, updateProfile);
router.delete("/:id", verifyToken, adminOnly, deleteUser);

export default router;