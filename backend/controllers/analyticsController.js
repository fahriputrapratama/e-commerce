import db from "../config/db.js";

// Helper agar db.query bisa menggunakan async/await
const runQuery = (sql) => {
  return new Promise((resolve, reject) => {
    db.query(sql, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
};

export const getAnalytics = async (req, res) => {
  try {
    // 1. Produk paling banyak dibeli (2025)
    // SQL: SELECT p.PRODUCT_NAME, SUM(od.QTY) AS TOTAL_JUMLAH FROM products p JOIN order_details od ON p.PRODUCT_ID = od.PRODUCT_ID JOIN orders o ON od.ORDER_ID = o.ORDER_ID WHERE YEAR(o.ORDER_DATE) = 2025 GROUP BY p.PRODUCT_ID ORDER BY TOTAL_JUMLAH DESC
    const q1 = await runQuery(`
      SELECT p.PRODUCT_NAME, SUM(od.QTY) AS TOTAL_JUMLAH
      FROM products p
      JOIN order_details od ON p.PRODUCT_ID = od.PRODUCT_ID
      JOIN orders o ON od.ORDER_ID = o.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = 2025
      GROUP BY p.PRODUCT_ID
      ORDER BY TOTAL_JUMLAH DESC
    `);

    // 2. Customer paling banyak order
    const q2 = await runQuery(`
      SELECT c.cust_name, COUNT(o.ORDER_ID) AS total_order
      FROM customers c
      JOIN orders o ON c.CUST_ID = o.CUST_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.CUST_ID, c.cust_name
      HAVING COUNT(o.ORDER_ID) = (
        SELECT MAX(jumlah_order)
        FROM (
          SELECT COUNT(ORDER_ID) AS jumlah_order
          FROM orders
          WHERE YEAR(ORDER_DATE) = YEAR(CURDATE()) - 1
          GROUP BY CUST_ID
        ) t
      )
    `);

    // 3. Customer nilai order terbesar
    const q3 = await runQuery(`
      SELECT c.cust_name, SUM(od.QTY * od.PRICE) AS total_nilai_order
      FROM customers c
      JOIN orders o ON c.CUST_ID = o.CUST_ID
      JOIN order_details od ON o.ORDER_ID = od.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.CUST_ID, c.cust_name
      HAVING SUM(od.QTY * od.PRICE) = (
        SELECT MAX(total_nilai)
        FROM (
          SELECT SUM(od2.QTY * od2.PRICE) AS total_nilai
          FROM orders o2
          JOIN order_details od2 ON o2.ORDER_ID = od2.ORDER_ID
          WHERE YEAR(o2.ORDER_DATE) = YEAR(CURDATE()) - 1
          GROUP BY o2.CUST_ID
        ) t
      )
    `);

    // 4. Customer jumlah item terbanyak
    const q4 = await runQuery(`
      SELECT c.cust_name, SUM(od.QTY) AS total_item
      FROM customers c
      JOIN orders o ON c.CUST_ID = o.CUST_ID
      JOIN order_details od ON o.ORDER_ID = od.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.CUST_ID, c.cust_name
      HAVING SUM(od.QTY) = (
        SELECT MAX(jumlah_item)
        FROM (
          SELECT SUM(od2.QTY) AS jumlah_item
          FROM orders o2
          JOIN order_details od2 ON o2.ORDER_ID = od2.ORDER_ID
          WHERE YEAR(o2.ORDER_DATE) = YEAR(CURDATE()) - 1
          GROUP BY o2.CUST_ID
        ) t
      )
    `);

    // 5. 10 produk terlaris
    const q5 = await runQuery(`
      SELECT p.PRODUCT_NAME, SUM(od.QTY) AS total_terjual
      FROM products p
      JOIN order_details od ON p.PRODUCT_ID = od.PRODUCT_ID
      JOIN orders o ON od.ORDER_ID = o.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY p.PRODUCT_ID, p.PRODUCT_NAME
      ORDER BY total_terjual DESC
      LIMIT 10
    `);

    // 6. Profit bulanan per produk
    const q6 = await runQuery(`
      SELECT p.PRODUCT_NAME,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=1 THEN od.QTY*od.PRICE ELSE 0 END) AS Januari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=2 THEN od.QTY*od.PRICE ELSE 0 END) AS Februari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=3 THEN od.QTY*od.PRICE ELSE 0 END) AS Maret,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=4 THEN od.QTY*od.PRICE ELSE 0 END) AS April,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=5 THEN od.QTY*od.PRICE ELSE 0 END) AS Mei,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=6 THEN od.QTY*od.PRICE ELSE 0 END) AS Juni,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=7 THEN od.QTY*od.PRICE ELSE 0 END) AS Juli,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=8 THEN od.QTY*od.PRICE ELSE 0 END) AS Agustus,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=9 THEN od.QTY*od.PRICE ELSE 0 END) AS September,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=10 THEN od.QTY*od.PRICE ELSE 0 END) AS Oktober,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=11 THEN od.QTY*od.PRICE ELSE 0 END) AS November,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=12 THEN od.QTY*od.PRICE ELSE 0 END) AS Desember
      FROM products p
      JOIN order_details od ON p.PRODUCT_ID = od.PRODUCT_ID
      JOIN orders o ON od.ORDER_ID = o.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY p.PRODUCT_ID, p.PRODUCT_NAME
    `);

    // 7. Jumlah penjualan bulanan per produk
    const q7 = await runQuery(`
      SELECT p.PRODUCT_NAME,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=1 THEN od.QTY ELSE 0 END) AS Januari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=2 THEN od.QTY ELSE 0 END) AS Februari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=3 THEN od.QTY ELSE 0 END) AS Maret,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=4 THEN od.QTY ELSE 0 END) AS April,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=5 THEN od.QTY ELSE 0 END) AS Mei,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=6 THEN od.QTY ELSE 0 END) AS Juni,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=7 THEN od.QTY ELSE 0 END) AS Juli,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=8 THEN od.QTY ELSE 0 END) AS Agustus,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=9 THEN od.QTY ELSE 0 END) AS September,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=10 THEN od.QTY ELSE 0 END) AS Oktober,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=11 THEN od.QTY ELSE 0 END) AS November,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=12 THEN od.QTY ELSE 0 END) AS Desember
      FROM products p
      JOIN order_details od ON p.PRODUCT_ID = od.PRODUCT_ID
      JOIN orders o ON od.ORDER_ID = o.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY p.PRODUCT_ID, p.PRODUCT_NAME
    `);

    // 8. Order bulanan per customer
    const q8 = await runQuery(`
      SELECT c.cust_name,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=1 THEN 1 ELSE 0 END) AS Januari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=2 THEN 1 ELSE 0 END) AS Februari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=3 THEN 1 ELSE 0 END) AS Maret,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=4 THEN 1 ELSE 0 END) AS April,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=5 THEN 1 ELSE 0 END) AS Mei,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=6 THEN 1 ELSE 0 END) AS Juni,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=7 THEN 1 ELSE 0 END) AS Juli,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=8 THEN 1 ELSE 0 END) AS Agustus,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=9 THEN 1 ELSE 0 END) AS September,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=10 THEN 1 ELSE 0 END) AS Oktober,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=11 THEN 1 ELSE 0 END) AS November,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=12 THEN 1 ELSE 0 END) AS Desember
      FROM customers c
      LEFT JOIN orders o ON c.CUST_ID = o.CUST_ID
      AND YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.CUST_ID, c.cust_name
    `);

    // 9. Nominal order bulanan per customer
    const q9 = await runQuery(`
      SELECT c.cust_name,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=1 THEN od.QTY*od.PRICE ELSE 0 END) AS Januari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=2 THEN od.QTY*od.PRICE ELSE 0 END) AS Februari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=3 THEN od.QTY*od.PRICE ELSE 0 END) AS Maret,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=4 THEN od.QTY*od.PRICE ELSE 0 END) AS April,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=5 THEN od.QTY*od.PRICE ELSE 0 END) AS Mei,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=6 THEN od.QTY*od.PRICE ELSE 0 END) AS Juni,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=7 THEN od.QTY*od.PRICE ELSE 0 END) AS Juli,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=8 THEN od.QTY*od.PRICE ELSE 0 END) AS Agustus,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=9 THEN od.QTY*od.PRICE ELSE 0 END) AS September,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=10 THEN od.QTY*od.PRICE ELSE 0 END) AS Oktober,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=11 THEN od.QTY*od.PRICE ELSE 0 END) AS November,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=12 THEN od.QTY*od.PRICE ELSE 0 END) AS Desember
      FROM customers c
      JOIN orders o ON c.CUST_ID = o.CUST_ID
      JOIN order_details od ON o.ORDER_ID = od.ORDER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.CUST_ID, c.cust_name
    `);

    // 10. Layanan bulanan per kasir
    const q10 = await runQuery(`
      SELECT c.EMAIL,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=1 THEN 1 ELSE 0 END) AS Januari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=2 THEN 1 ELSE 0 END) AS Februari,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=3 THEN 1 ELSE 0 END) AS Maret,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=4 THEN 1 ELSE 0 END) AS April,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=5 THEN 1 ELSE 0 END) AS Mei,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=6 THEN 1 ELSE 0 END) AS Juni,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=7 THEN 1 ELSE 0 END) AS Juli,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=8 THEN 1 ELSE 0 END) AS Agustus,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=9 THEN 1 ELSE 0 END) AS September,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=10 THEN 1 ELSE 0 END) AS Oktober,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=11 THEN 1 ELSE 0 END) AS November,
        SUM(CASE WHEN MONTH(o.ORDER_DATE)=12 THEN 1 ELSE 0 END) AS Desember
      FROM cashiers c
      JOIN orders o ON c.USER_ID = o.USER_ID
      WHERE YEAR(o.ORDER_DATE) = YEAR(CURDATE()) - 1
      GROUP BY c.USER_ID, c.EMAIL
    `);

    res.json({
      q1, q2, q3, q4, q5, q6, q7, q8, q9, q10
    });

  } catch (err) {
    console.error("Database Analytics Error:", err);
    res.status(500).json({ message: err.message });
  }
};