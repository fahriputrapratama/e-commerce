import db from "../config/db.js";

// 1. TAMBAH KE KERANJANG
export const addToCart = (req, res) => {
  const { product_id, quantity } = req.body;
  const customer_id = req.user.id; // Didapat dari Middleware (Token)

  // Cek apakah produk sudah ada di keranjang user ini?
  const checkSql = "SELECT * FROM carts WHERE customer_id = ? AND product_id = ?";
  
  db.query(checkSql, [customer_id, product_id], (err, results) => {
    if (err) return res.status(500).json(err);

    if (results.length > 0) {
      // KASUS A: Barang sudah ada -> Update Quantity
      const newQty = results[0].quantity + parseInt(quantity);
      const updateSql = "UPDATE carts SET quantity = ? WHERE cart_id = ?";
      
      db.query(updateSql, [newQty, results[0].cart_id], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Jumlah produk diperbarui di keranjang" });
      });

    } else {
      // KASUS B: Barang belum ada -> Insert Baru
      const insertSql = "INSERT INTO carts (customer_id, product_id, quantity) VALUES (?, ?, ?)";
      
      db.query(insertSql, [customer_id, product_id, quantity], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Produk berhasil masuk keranjang" });
      });
    }
  });
};

// 2. LIHAT KERANJANG (JOIN dengan Tabel Produk)
export const getCart = (req, res) => {
  const customer_id = req.user.id;

  const sql = `
    SELECT 
      c.cart_id, 
      c.quantity, 
      p.PRODUCT_ID as product_id, 
      p.PRODUCT_NAME as name, 
      p.PRICE as price, 
      p.IMAGE as image
    FROM carts c
    JOIN products p ON c.product_id = p.PRODUCT_ID
    WHERE c.customer_id = ?
  `;

  db.query(sql, [customer_id], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
};

// 3. UPDATE QUANTITY (Tombol + dan -)
export const updateCartQty = (req, res) => {
  const { quantity } = req.body; // quantity baru
  const { id } = req.params; // cart_id

  db.query("UPDATE carts SET quantity = ? WHERE cart_id = ?", [quantity, id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Quantity updated" });
  });
};

// 4. HAPUS ITEM
export const deleteCartItem = (req, res) => {
  const { id } = req.params; // cart_id
  
  db.query("DELETE FROM carts WHERE cart_id = ?", [id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Item dihapus" });
  });
};