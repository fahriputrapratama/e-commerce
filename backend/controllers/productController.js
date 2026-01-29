import db from "../config/db.js";

// Helper ID Generator
const generateID = () => Math.floor(1000 + Math.random() * 9000).toString();

// Ambil daftar produk (GET /)
export const getProducts = (req, res) => {
  const { q } = req.query;

  let sql = `
    SELECT 
      PRODUCT_ID as id, 
      PRODUCT_NAME as name, 
      DESCRIPTION as description, 
      PRICE as price, 
      IMAGE as image, 
      STOCK as stock 
    FROM products
  `;

  if (q) {
    sql += ` WHERE PRODUCT_NAME LIKE ? OR DESCRIPTION LIKE ?`;
    const keyword = `%${q}%`;
    db.query(sql, [keyword, keyword], (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    });
  } else {
    db.query(sql, (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    });
  }
};

export const getProductById = (req, res) => {
  // Update: Tambahkan DESCRIPTION as description (KHUSUS GET BY ID)
  const sql = `
    SELECT 
      PRODUCT_ID as id, 
      PRODUCT_NAME as name, 
      DESCRIPTION as description, 
      PRICE as price, 
      IMAGE as image, 
      CATEGORY_ID as category_id, 
      STOCK as stock 
    FROM products 
    WHERE PRODUCT_ID = ?
  `;

  db.query(sql, [req.params.id], (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result[0] || {});
    }
  );
};

export const createProduct = (req, res) => {
  // Terima field description dari frontend
  const { category_id, name, description, price, stock, image } = req.body;
  const newId = generateID();
  const now = new Date();
  
  // Default value jika kosong
  const finalImage = image || ""; 
  const finalDesc = description || "-";

  const sql = `INSERT INTO products 
               (PRODUCT_ID, CATEGORY_ID, PRODUCT_NAME, DESCRIPTION, PRICE, STOCK, IMAGE, CREATED_AT, CREATED_BY, UPDATED_AT, UPDATED_BY) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SYSTEM', ?, 'SYSTEM')`;
  
  db.query(sql, [newId, category_id, name, finalDesc, price, stock || 0, finalImage, now, now], (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ 
        id: newId, 
        category_id, 
        name, 
        description: finalDesc, 
        price, 
        stock, 
        image: finalImage 
      });
    }
  );
};

export const updateProduct = (req, res) => {
  const { name, description, price, stock, image } = req.body;
  
  // Update query agar menyertakan description
  const sql = "UPDATE products SET PRODUCT_NAME = ?, DESCRIPTION = ?, PRICE = ?, STOCK = ?, IMAGE = ? WHERE PRODUCT_ID = ?";
  
  db.query(
    sql,
    [name, description, price, stock, image, req.params.id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Product updated" });
    }
  );
};

export const deleteProduct = (req, res) => {
  db.query("DELETE FROM products WHERE PRODUCT_ID = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Product deleted" });
  });
};