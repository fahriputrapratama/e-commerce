import express from "express";
import dotenv from "dotenv";
import cors from "cors";

// Routes
import userRoutes from "./routes/userRoutes.js";
import categoriesRoutes from "./routes/categoriesRoutes.js";
import productRoutes from "./routes/productRouter.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Main Routes
app.use("/users", userRoutes);
app.use("/categories", categoriesRoutes);
app.use("/products", productRoutes); 
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);

// Admin Routes (Endpoint akan menjadi http://localhost:3000/admin/analytics)
app.use("/admin", adminRoutes); 

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});