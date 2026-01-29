import jwt from "jsonwebtoken";

// PENTING: Harus sama persis dengan yang ada di adminController.js
// Kalau di sana huruf kecil, di sini juga wajib huruf kecil.
const SECRET_KEY = process.env.JWT_SECRET || "rahasia_negara"; 

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.status(401).json({ message: "Akses Ditolak! Anda belum login." });

  // Gunakan variabel SECRET_KEY, jangan hardcode string biar konsisten
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: "Token tidak valid atau kadaluarsa." });
    
    req.user = user; 
    next();
  });
};

export const adminOnly = (req, res, next) => {
  // Cek apakah user ada DAN role-nya admin
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Akses Terlarang! Khusus Admin." });
  }
  next();
};