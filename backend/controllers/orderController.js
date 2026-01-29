import db from "../config/db.js";

// Helper: Generate Receipt Number (Contoh: INV-20231025-1234)
const generateReceipt = () => {
  const date = new Date().toISOString().slice(0,10).replace(/-/g,"");
  const random = Math.floor(1000 + Math.random() * 9000);
  return `INV-${date}-${random}`;
};

export const checkout = (req, res) => {
  const cust_id = req.user.id; 

  console.log("Mulai Checkout untuk Cust ID:", cust_id); // Debug 1

  const getCartSql = `
    SELECT c.cart_id, c.product_id, c.quantity, p.PRICE as price
    FROM carts c
    JOIN products p ON c.product_id = p.PRODUCT_ID
    WHERE c.customer_id = ?
  `;

  db.query(getCartSql, [cust_id], (err, cartItems) => {
    // PERBAIKAN ERROR HANDLING
    if (err) {
      console.error("Error Ambil Cart:", err);
      return res.status(500).json({ message: "Gagal ambil keranjang: " + err.sqlMessage });
    }
    
    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Keranjang belanja Anda kosong!" });
    }

    let grandTotal = 0;
    cartItems.forEach(item => {
      grandTotal += item.price * item.quantity;
    });

    console.log("Total Belanja:", grandTotal); 

    const receiptNo = generateReceipt();
    
    // UPDATE LOGIKA: USER_ID diisi null (kosong) karena belum diproses kasir
    const orderSql = `
      INSERT INTO orders 
      (ORDER_DATE, CUST_ID, USER_ID, TOTAL, METHOD_ID, RECEIPT_NUMBER) 
      VALUES (NOW(), ?, NULL, ?, '1', ?)
    `;

    db.query(orderSql, [cust_id, grandTotal, receiptNo], (err, result) => {
      // PERBAIKAN ERROR HANDLING
      if (err) {
        console.error("Error Insert Order:", err);
        return res.status(500).json({ message: "Gagal buat order: " + err.sqlMessage });
      }
      
      const newOrderId = result.insertId;
      console.log("Order ID Baru:", newOrderId);

      const detailValues = cartItems.map(item => [item.quantity, item.price, newOrderId, item.product_id]);
      const detailSql = "INSERT INTO order_details (QTY, PRICE, ORDER_ID, PRODUCT_ID) VALUES ?";
      
      db.query(detailSql, [detailValues], (err) => {
        // PERBAIKAN ERROR HANDLING
        if (err) {
          console.error("Error Insert Details:", err);
          return res.status(500).json({ message: "Gagal simpan detail: " + err.sqlMessage });
        }

        db.query("DELETE FROM carts WHERE customer_id = ?", [cust_id], (err) => {
          if (err) console.error("Gagal hapus cart (abaikan):", err); // Jangan gagalkan order cuma karena ini
          
          res.json({ 
            message: "Checkout Berhasil!", 
            orderId: newOrderId,
            receipt: receiptNo,
            total: grandTotal
          });
        });
      });
    });
  });
};

export const getMyOrders = (req, res) => {
  const cust_id = req.user.id; // Dari Token

  // Query ini mengambil Header Order + 1 Produk Utama (untuk thumbnail)
  // Kita Group By Order ID agar tidak duplikat
  const sql = `
    SELECT 
      o.ORDER_ID, 
      o.ORDER_DATE, 
      o.TOTAL, 
      o.STATUS, 
      o.RECEIPT_NUMBER,
      p.PRODUCT_NAME as first_product_name,
      p.IMAGE as first_product_image,
      (SELECT COUNT(*) FROM order_details od2 WHERE od2.ORDER_ID = o.ORDER_ID) as total_items
    FROM orders o
    JOIN order_details od ON o.ORDER_ID = od.ORDER_ID
    JOIN products p ON od.PRODUCT_ID = p.PRODUCT_ID
    WHERE o.CUST_ID = ?
    GROUP BY o.ORDER_ID
    ORDER BY o.ORDER_DATE DESC
  `;

  db.query(sql, [cust_id], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
};

// REVISI controllers/orderController.js
export const getOrderDetail = (req, res) => {
  const order_id = req.params.id;
  const user_role = req.user.role; // Ambil role dari token
  const user_id = req.user.id;     // ID user dari token

  // 1. Ambil Header Order
  // Jika Admin: Ambil semua tanpa cek CUST_ID
  // Jika User: Wajib cek CUST_ID milik dia sendiri
  let sqlOrder = "SELECT o.*, c.CUST_NAME as customer_name FROM orders o JOIN customers c ON o.CUST_ID = c.CUST_ID WHERE o.ORDER_ID = ?";
  let queryParams = [order_id];

  if (user_role !== 'admin') {
    sqlOrder += " AND o.CUST_ID = ?";
    queryParams.push(user_id);
  }

  db.query(sqlOrder, queryParams, (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ message: "Pesanan tidak ditemukan" });

    const orderData = results[0];

    // 2. Ambil Item Produknya
    const sqlItems = `
      SELECT od.QTY, od.PRICE, p.PRODUCT_NAME, p.IMAGE
      FROM order_details od
      JOIN products p ON od.PRODUCT_ID = p.PRODUCT_ID
      WHERE od.ORDER_ID = ?
    `;

    db.query(sqlItems, [order_id], (err, items) => {
      if (err) return res.status(500).json(err);
      res.json({ header: orderData, items: items });
    });
  });
};

export const getAllOrders = (req, res) => {
  // Query tanpa WHERE CUST_ID, dan di-JOIN dengan tabel customers untuk dapat nama
  const sql = `
    SELECT 
      o.*, 
      c.CUST_NAME as customer_name 
    FROM orders o
    JOIN customers c ON o.CUST_ID = c.CUST_ID
    ORDER BY o.ORDER_DATE DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Gagal mengambil data orders" });
    }
    res.json(results);
  });
};

export const updateOrderStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  // 1. Cek dulu apakah data status dikirim?
  if (!status) {
    return res.status(400).json({ message: "Status baru wajib dikirim!" });
  }

  // 2. Query Update (Gunakan gaya Callback agar sesuai dengan settingan DB kamu)
  const sql = "UPDATE orders SET STATUS = ? WHERE ORDER_ID = ?";

  db.query(sql, [status, id], (err, result) => {
    // A. Jika Error Database (Misal salah nama tabel/kolom)
    if (err) {
      console.error("Error Update Status:", err); // Cek terminal server utk lihat detail error
      return res.status(500).json({ 
        message: "Gagal update database", 
        error: err.sqlMessage // Kirim detail error ke frontend biar ketahuan
      });
    }

    // B. Jika Berhasil tapi tidak ada baris yang berubah (ID Salah)
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Order ID tidak ditemukan" });
    }

    // C. Sukses
    res.status(200).json({ 
      message: "Status berhasil diperbarui!", 
      data: { id, status } 
    });
  });
};