import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "./prismaClient.js";
import authRoutes from "./routes/authRoutes.js";
import authMiddleware from "./middleware/authMiddleware.js";
import accountRoutes from "./routes/accountRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173'
}))

app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/analytics", analyticsRoutes);

// Health check API
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'MoneyMate API is running',
        timestamp: new Date().toISOString()
    })
});

app.get('/api/health/db', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.status(200).json({
            success: true,
            message: 'MoneyMate database is connected'
        });
    } catch (error) {
        console.error('Database health check failed:', error.message);

        res.status(503).json({
            success: false,
            message: 'Database connection failed'
        });
    }
});

// Protected test API
app.get("/api/protected", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication successful",
        userId: req.user.id
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`MoneyMate backend running on port ${PORT}`);
})