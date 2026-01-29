import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Pastikan ini sama dengan middleware
const SECRET_KEY = process.env.JWT_SECRET || "rahasia_negara";

// 1. REGISTER ADMIN
export const registerAdmin = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username dan Password wajib diisi!" });
  }

  const userId = username.substring(0, 8).toUpperCase();

  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const sql = "INSERT INTO cashiers (USER_ID, USERNAME, PASSWORD) VALUES (?, ?, ?)";
    
    db.query(sql, [userId, username, hashedPassword], (err, result) => {
      if (err) {
        console.error("Error DB:", err);
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: "Username/ID sudah digunakan." });
        return res.status(500).json({ message: "Gagal mendaftar ke database.", error: err.sqlMessage });
      }
      res.status(201).json({ message: "Admin berhasil didaftarkan!" });
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// 2. LOGIN ADMIN
export const loginAdmin = (req, res) => {
  const { username, password } = req.body;

  const sql = "SELECT * FROM cashiers WHERE USERNAME = ?";
  
  db.query(sql, [username], async (err, results) => {
    if (err) return res.status(500).json(err);
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Username tidak ditemukan." });
    }

    const admin = results[0];

    const isMatch = await bcrypt.compare(password, admin.PASSWORD);
    if (!isMatch) {
      return res.status(400).json({ message: "Password salah." });
    }

    // Payload token
    const token = jwt.sign(
      { id: admin.USER_ID, role: 'admin', name: admin.USERNAME }, 
      SECRET_KEY, 
      { expiresIn: "12h" }
    );

    res.json({
      message: "Login Berhasil",
      token: token,
      admin: {
        id: admin.USER_ID,
        name: admin.USERNAME,
      }
    });
  });
};