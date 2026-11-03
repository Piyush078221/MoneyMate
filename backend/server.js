import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173'
}))

app.use(express.json())

// Health check API
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'MoneyMate API is running',
        timestamp: new Date().toISOString()
    })
})

// Start server
app.listen(PORT, () => {
    console.log(`MoneyMate backend running on port ${PORT}`);
})