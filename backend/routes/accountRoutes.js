import express from "express";
import { z } from "zod";
import prisma from "../prismaClient.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All account routes require authentication
router.use(authMiddleware);

// Account creation validation
const accountSchema = z.object({
    name: z.string().trim().min(2).max(50),

    type: z.enum([
        "CASH",
        "BANK",
        "WALLET",
        "CREDIT_CARD",
        "OTHER"
    ]),

    openingBalance: z.coerce.number()
        .finite()
        .min(0)
        .max(9999999999.99)
        .default(0),

    currency: z.string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{3}$/)
        .default("INR")
});

// Account update validation
const updateAccountSchema = accountSchema
    .partial()
    .refine(
        data => Object.keys(data).length > 0,
        { message: "At least one field is required" }
    );

// Validate account ID
const accountIdSchema = z.string().uuid();

// GET /api/accounts/inactive
// GET all inactive accounts belonging to the logged-in user
router.get("/inactive", async (req, res) => {
    try {
        const accounts = await prisma.account.findMany({
            where: {
                userId: req.user.id,
                isActive: false
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: accounts.length,
            accounts
        });

    } catch (error) {
        console.error("Get inactive accounts error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve inactive accounts"
        });
    }
});

// GET /api/accounts
// Get all active accounts belonging to the logged-in user
router.get("/", async (req, res) => {
    try {
        const accounts = await prisma.account.findMany({
            where: {
                userId: req.user.id,
                isActive: true
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: accounts.length,
            accounts
        });

    } catch (error) {
        console.error("Get accounts error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve accounts"
        });
    }
});

// POST /api/accounts
// Create a new account
router.post("/", async (req, res) => {
    try {
        const result = accountSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account details",
                errors: result.error.issues
            });
        }

        const { name, type, openingBalance, currency } = result.data;

        const account = await prisma.account.create({
            data: {
                name,
                type,
                openingBalance,
                currency,
                userId: req.user.id
            }
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            account
        });

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "An account with this name already exists"
            });
        }

        console.error("Create account error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create account"
        });
    }
});

// PATCH /api/accounts/:id
// Update an account owned by the logged-in user
router.patch("/:id", async (req, res) => {
    try {
        const idResult = accountIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account ID"
            });
        }

        const result = updateAccountSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account details",
                errors: result.error.issues
            });
        }

        const existingAccount = await prisma.account.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id,
                isActive: true
            }
        });

        if (!existingAccount) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        const account = await prisma.account.update({
            where: {
                id: existingAccount.id
            },
            data: result.data
        });

        return res.status(200).json({
            success: true,
            message: "Account updated successfully",
            account
        });

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "An account with this name already exists"
            });
        }

        console.error("Update account error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update account"
        });
    }
});

// PATCH /api/accounts/:id/reactive
// Reactivate an inactive account
router.patch("/:id/reactivate", async (req, res) => {
    try {
        const idResult = accountIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account ID"
            });
        }

        const existingAccount = await prisma.account.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id,
                isActive: false
            }
        });

        if (!existingAccount) {
            return res.status(404).json({
                success: false,
                message: "Inactive account not found"
            });
        }

        const account = await prisma.account.update({
            where: {
                id: existingAccount.id
            },
            data: {
                isActive: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Account reactivated successfully",
            account
        });

    } catch (error) {
        console.error("Reactivate account error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reactivate account"
        });
    }
});

// DELETE /api/accounts/:id
// Soft-delete an account
router.delete("/:id", async (req, res) => {
    try {
        const idResult = accountIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account ID"
            });
        }

        const existingAccount = await prisma.account.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id,
                isActive: true
            }
        });

        if (!existingAccount) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        await prisma.account.update({
            where: {
                id: existingAccount.id
            },
            data: {
                isActive: false
            }
        });

        return res.status(200).json({
            success: true,
            message: "Account deactivated successfully"
        });

    } catch (error) {
        console.error("Deactivate account error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to deactivate account"
        });
    }
});

export default router;