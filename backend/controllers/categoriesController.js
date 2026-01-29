import db from "../config/db.js";

// Helper ID Generator
const generateID = () => Math.floor(100 + Math.random() * 900).toString();

export const getCategories = (req, res) => {
  // Alias biar frontend tetep bacanya 'id' dan 'name'
  db.query("SELECT CATEGORY_ID as id, CATEGORY as name FROM product_categories", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

export const getCategoriesById = (req, res) => {
  db.query(
    "SELECT CATEGORY_ID as id, CATEGORY as name FROM product_categories WHERE CATEGORY_ID = ?",
    [req.params.id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result[0] || {});
    }
  );
};

export const createCategory = (req, res) => {
  const { name } = req.body;
  const newId = generateID();
  
  db.query(
    "INSERT INTO product_categories (CATEGORY_ID, CATEGORY) VALUES (?, ?)",
    [newId, name],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ id: newId, name });
    }
  );
};

export const updateCategory = (req, res) => {
  const { name } = req.body;
  db.query(
    "UPDATE product_categories SET CATEGORY = ? WHERE CATEGORY_ID = ?",
    [name, req.params.id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Category updated" });
    }
  );
};

export const deleteCategory = (req, res) => {
  db.query("DELETE FROM product_categories WHERE CATEGORY_ID = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Category deleted" });
  });
};

// Khusus: Ambil produk berdasarkan kategori
// Perhatikan nama kolom tabel products (CATEGORY_ID, PRODUCT_NAME, PRICE)
export const productByCategory = (req, res) => {
  db.query(
    "SELECT PRODUCT_ID as id, PRODUCT_NAME as name, PRICE as price FROM products WHERE CATEGORY_ID = ?",
    [req.params.id],
    (err, results) => {
      if (err) return res.status(500).json(err);
      res.json(results);
    }
  );
};