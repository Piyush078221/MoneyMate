import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    createTransaction,
    getTransactions,
    getTransactionById,
    updateTransaction,
    deleteTransaction,
    getTransactionSummary
} from "../controllers/transaction.controller.js";

const router = express.Router();

// Protect all transaction routes
router.use(authMiddleware);

// Create Transaction
router.post("/", createTransaction);

// Get all transactions
router.get("/", getTransactions);

// Get transaction summary
router.get("/summary", getTransactionSummary);

// Get single transaction
router.get("/:id", getTransactionById);

// Update transaction
router.patch("/:id", updateTransaction);

// Delete transaction
router.delete("/:id", deleteTransaction);

export default router;