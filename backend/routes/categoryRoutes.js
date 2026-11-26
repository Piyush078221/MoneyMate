import express from "express";
import { success, z } from "zod";
import prisma from "../prismaClient";
import authMiddleware from "../middleware/authMiddleware";

const router = express.Router();

router.use(authMiddleware);

// Category validation
const categorySchema = z.object({
    name: z.string().trim().min(2).max(50),
    type: z.enum(["INCOME", "EXPENSE"])
});

const categoryIdSchema = z.string().uuid();

// Get /api/categories
// Get default and user-owned categories
router.get("/", async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            where: {
                OR: [
                    { userId: null },
                    { userId: req.user.id }
                ]
            },
            orderBy: [
                { type: "asc" },
                { name: "desc" }
            ]
        });

        return res.status(200).json({
            success: true,
            count: categories.length,
            categories
        });
    } catch (error) {
        console.error("Get categories error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve categories"
        });
    }
});

// POST /api/categories
// Create a custom category
router.post("/", async (req, res) => {
    try {
        const result = categorySchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid category details",
                errors: result.error.issues
            });
        }

        const { name, type } = result.data;

        const category = await prisma.category.create({
            data: {
                name,
                type,
                userId: req.user.id,
                isDefault: false
            }
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            category
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "This category already exists"
            });
        }

        console.error("Create category error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create category"
        });
    }
});

// PATCH /api/categories/:id
// Update only user-owned categories
router.patch("/:id", async (req, res) => {
    try {
        const idResult = categoryIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        const result = categorySchema
            .partial()
            .refine(
                data => Object.keys(data).length > 0,
                { message: "At least one field is required" }
            )
            .safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid category details",
                errors: result.error.issues
            });
        }

        const existingCategory = await prisma.category.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id,
                isDefault: false
            }
        });

        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: "Custom category not found"
            });
        }

        const category = await prisma.category.update({
            where: {
                id: existingCategory.id
            },
            data: result.data
        });

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            category
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "This category already exists"
            });
        }

        console.error("Update category error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update category"
        });
    }
});

// DELETE /api/categories/:id
// DELETE only user-owned categories
router.delete("/:id", async (req, res) => {
    try {
        const idResult = categoryIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        const existingCategory = await prisma.category.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id,
                isDefault: false
            }
        });

        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: "Custom category not found"
            });
        }

        await prisma.category.delete({
            where: {
                id: existingCategory.id
            }
        });

        return res.status(200).json({
            success: true,
            message: "Category deleted successfully"
        });
    } catch (error) {
        console.error("Delete category error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete category"
        });
    }
});

export default router;