import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../prismaClient.js";
import defaultCategories from "../constants/defaultCategories.js";
import authMiddleware from "../middleware/authMiddleware.js"

const router = express.Router();

// Registration validition
const registrationSchema = z.object({
    name: z.string().trim().min(2).max(50),
    email: z.string().trim().email().transform(value => value.toLowerCase()),
    password: z.string().min(8).max(72)
});

// Login validation
const loginSchema = z.object({
    email: z.string().trim().email().transform(value => value.toLowerCase()),
    password: z.string().min(1)
});

// Generate JWT
function generateToken(userId) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        { userId },
        secret,
        { expiresIn: "1d" }
    );
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        const result = registrationSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration details",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const { name, email, password } = result.data;

        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);
      
        const user = await prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                name,
                email,
                passwordHash,
                },
                select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                },
            });

            await tx.category.createMany({
                data: defaultCategories.map((category) => ({
                  ...category,
                  userId: newUser.id,
                  isDefault: true,
                })),
            });

            return newUser;
        });

        const token = generateToken(user.id);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            token,
            user
        });
    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during registration"
        });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid login details",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const { email, password } = result.data;

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user.id);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during login"
        });
    }
});

// GET /api/auth/me
router.get("/me", authMiddleware, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id
            },
            select: {
                id: true,
                name: true,
                email: true,
                currency: true,
                dateFormat: true,
                locale: true,
                createdAt: true,
                updatedAt: true
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.error("Get profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while fetching profile"
        });
    }
});

// Profile update validation
const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(50)
});

// PUT /api/auth/profile
router.put("/profile", authMiddleware, async (req, res) => {
    try {
        const result = updateProfileSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile details",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const {name} = result.data;

        const user = await prisma.user.update({
            where: {
                id: req.user.id
            },
            data: {
                name
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user
        });
    } catch (error) {
        console.error("Update profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while updating profile"
        });
    }
});

// Preferences Validation
const updatePreferencesSchema = z.object({
    currency: z.literal("INR"),
    dateFormat: z.enum([
        "DD/MM/YYYY",
        "MM/DD/YYYY",
        "YYYY-MM-DD"
    ]),
    locale: z.enum([
        "en-IN",
        "en-US"
    ])
});

// Change password validation
const changePasswordSchema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(72)
});

// PUT /api/auth/change-password
router.put("/change-password", authMiddleware, async (req, res) => {
    try {
        const result = changePasswordSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid password details",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const {currentPassword, newPassword} = result.data;

        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id
            },
            select: {
                id: true,
                passwordHash: true
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const passwordMatch = await bcrypt.compare(
            currentPassword, user.passwordHash
        );


        if (!passwordMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        const samePassword = await bcrypt.compare(
            newPassword, user.passwordHash
        );

        if (samePassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from current password"
            });
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 12);

        await prisma.user.update({
            where: {
                id: req.user.id
            },
            data: {
                passwordHash: newPasswordHash
            }
        });

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });
    } catch (error) {
        console.error("Change password error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while changing password"
        });
    }
});

// PUT /api/auth/preferences
router.put("/preferences", authMiddleware, async (req, res) => {
    try {
        const result = updatePreferencesSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid preferences",
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const {currency, dateFormat, locale} = result.data;

        const user = await prisma.user.update({
            where: {
                id: req.user.id
            },
            data: {
                currency,
                dateFormat,
                locale
            },
            select: {
                id: true,
                currency: true,
                dateFormat: true,
                locale: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Preferences updated successfully",
            preferences: user
        });
    } catch (error) {
        console.error("Change preference error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while updating preferences"
        });
    }
});

export default router;