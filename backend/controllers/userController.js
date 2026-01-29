import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// PERBAIKAN 1: Definisikan SECRET_KEY agar sama persis dengan Middleware & Admin
const SECRET_KEY = process.env.JWT_SECRET || "rahasia_negara"; 

// Helper ID Generator
const generateID = () => Math.floor(10000000 + Math.random() * 90000000).toString();

// --- REGISTER (DAFTAR) ---
export const registerUser = async (req, res) => {
  const { name, email, password, address, phone } = req.body;

  const checkEmail = "SELECT * FROM customers WHERE EMAIL = ?";
  db.query(checkEmail, [email], async (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length > 0) return res.status(400).json({ message: "Email sudah terdaftar!" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newId = generateID();
    const now = new Date();
    
    const sql = `INSERT INTO customers 
                 (CUST_ID, CUST_NAME, EMAIL, PASSWORD, ADDRESS, CONTACT_NUMBER, PLACE_OF_BIRTH, DATE_OF_BIRTH, GENDER_ID, CREATED_AT) 
                 VALUES (?, ?, ?, ?, ?, ?, '-', '2000-01-01', 'L', ?)`;

    db.query(sql, [newId, name, email, hashedPassword, address || "-", phone || "-", now], (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Registrasi berhasil!", id: newId });
    });
  });
};

// --- LOGIN (MASUK) ---
export const loginUser = (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM customers WHERE EMAIL = ?";
  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ message: "Email tidak ditemukan!" });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.PASSWORD);
    if (!isMatch) return res.status(400).json({ message: "Password salah!" });

    // REVISI DI SINI: Gunakan variabel SECRET_KEY, bukan string manual
    // Tambahkan role: 'user' agar lebih konsisten
    const token = jwt.sign(
      { id: user.CUST_ID, name: user.CUST_NAME, role: 'user' }, 
      SECRET_KEY, 
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login berhasil",
      token: token,
      user: {
        id: user.CUST_ID,
        name: user.CUST_NAME,
        email: user.EMAIL
      }
    });
  });
};

// controllers/userController.js
export const getUsers = (req, res) => {
  const sql = `
    SELECT 
      CUST_ID as id, 
      CUST_NAME as name, 
      ADDRESS as address, 
      PLACE_OF_BIRTH as pobs, 
      DATE_OF_BIRTH as dobs, 
      CONTACT_NUMBER as phone, 
      EMAIL as email, 
      GENDER_ID as gender 
    FROM customers
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results); 
  });
};

// --- GET MY PROFILE ---
export const getMyProfile = (req, res) => {
  const userId = req.user.id; 

  const sql = "SELECT CUST_NAME, EMAIL, CONTACT_NUMBER, ADDRESS FROM customers WHERE CUST_ID = ?";
  
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ message: "User tidak ditemukan" });
    
    res.json(results[0]);
  });
};

export const updateProfile = (req, res) => {
  // Ambil ID dari URL parameter
  const userId = req.params.id; 
  const { name, email, address, phone, pobs, dobs, gender } = req.body;

  const sql = `
    UPDATE customers 
    SET CUST_NAME = ?, EMAIL = ?, ADDRESS = ?, CONTACT_NUMBER = ?, 
        PLACE_OF_BIRTH = ?, DATE_OF_BIRTH = ?, GENDER_ID = ?
    WHERE CUST_ID = ?
  `;

  db.query(sql, [name, email, address, phone, pobs, dobs, gender, userId], (err, result) => {
    if (err) return res.status(500).json({ message: "Gagal update database", error: err });
    res.json({ message: "Profil pelanggan berhasil diperbarui!" });
  });
};

// --- UPDATE ALAMAT ---
export const updateAddress = (req, res) => {
  const userId = req.user.id;
  const { address } = req.body;

  const sql = "UPDATE customers SET ADDRESS = ? WHERE CUST_ID = ?";

  db.query(sql, [address, userId], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Alamat berhasil disimpan!" });
  });
};

export const getUserById = (req, res) => {
  const { id } = req.params; // Mengambil ID dari URL parameter /users/:id

  const sql = `
    SELECT 
      CUST_ID as id, 
      CUST_NAME as name, 
      EMAIL as email, 
      ADDRESS as address, 
      CONTACT_NUMBER as phone,
      PLACE_OF_BIRTH as pobs,
      DATE_OF_BIRTH as dobs,
      GENDER_ID as gender
    FROM customers 
    WHERE CUST_ID = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ message: "User tidak ditemukan" });
    
    res.json(results[0]); // Mengembalikan objek user tunggal
  });
};

export const deleteUser = (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM customers WHERE CUST_ID = ?", [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Gagal menghapus dari database" });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "ID Pelanggan tidak ditemukan" });
    }

    res.json({ message: "Pelanggan berhasil dihapus" });
  });
};