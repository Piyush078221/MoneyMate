import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../prismaClient.js";
import defaultCategories from "../constants/defaultCategories.js";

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

export default router;