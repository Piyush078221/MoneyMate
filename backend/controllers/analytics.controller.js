import { date, success } from "zod";
import prisma from "../prismaClient";

// GET /api/analytics/overview
// GET financial overview for the logged-in user
export const getAnalyticsOverview = async (req, res) => {
    try {
        const userId = req.user.id;

        const {startDate, endDate} = req.query;

        // Validate date format (YYYY-MM-DD)
        const isValidate = (date) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return false;
            }

            const parsedDate = new Date(`${date}T00:00:00.000Z`);

            return (
                !Number.isNaN(parsedDate.getTime()) &&
                parsedDate.toISOString().slice(0, 10) === date
            );
        };

        if (
            (startDate && !isValidate(startDate)) ||
            (endDate && !isValidate(endDate))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid date format. Use YYYY-MM-DD."
            });
        }

        // Build transaction date filter
        const dateFilter = {};

        if (startDate) {
            dateFilter.gte = new Date(`${startDate}T00:00:00.000Z`);
        }

        if (endDate) {
            const nextDay = new Date(`${endDate}T00:00:00.000Z`);
            nextDay.setUTCDate(nextDay.getUTCDate() + 1);

            // Exclusive upper boundary includes the entries end date
            dateFilter.lt = nextDay;
        }

        const where = {
            userId,
            ...(Object.keys(dateFilter).length > 0 && {
                transactionDate: dateFilter
            })
        };

        // Calculate totals grouped by transaction type
        const summary = await prisma.transaction.groupBy({
            by: ["type"],
            where,
            _sum: {
                amount: true
            },
            _count: {
                _all: true
            }
        });

        const incomeGroup = summary.find(
        (item) => item.type === "INCOME"
        );

        const expenseGroup = summary.find(
        (item) => item.type === "EXPENSE"
        );

        const totalIncome = Number(incomeGroup?._sum.amount ?? 0);

        const totalExpense = Number(expenseGroup?._sum.amount ?? 0);

        const netSavings = totalIncome - totalExpense;

        const savingsRate = totalIncome > 0
            ? (netSavings / totalIncome) * 100
            : 0;

        const transactionCount = summary.reduce(
            (total, item) => total + item._count._all, 0
        );

        return res.status(200).json({
            success: true,
            overview: {
                totalIncome: Number(totalIncome.toFixed(2)),
                totalExpense: Number(totalExpense.toFixed(2)),
                netSavings: Number(netSavings.toFixed(2)),
                savingsRate: Number(savingsRate.toFixed(2)),
                transactionCount
            }
        });
    } catch (error) {
        console.error("Analytics overview error:", error);

        return res.status(5000).json({
            success: false,
            message: "Failed to retrieve analytics overview"
        });
    }
};

// GET /api/analytics/categories
// GET category-wise expense breakdown
export const getCategoryAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;

        const {startDate, endDate} = req.query;

        // Validate date format (YYYY-MM-DD)
        const isValidate = (date) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return false;
            }

            const parsedDate = new Date(`${date}T00:00:00.000Z`);

            return (
                !Number.isNaN(parsedDate.getTime()) &&
                parsedDate.toISOString().slice(0, 10) === date
            );
        };

        if (
            (startDate && !isValidate(startDate)) ||
            (endDate && !isValidate(endDate))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid date format. Use YYYY-MM-DD."
            });
        }

        if (startDate && endDate && startDate > endDate) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be after end date."
            });
        }

        // Build transaction date filter
        const dateFilter = {};

        if (startDate) {
            dateFilter.gte = new Date(`${startDate}T00:00:00.000Z`);
        }

        if (endDate) {
            const nextDay = new Date(`${endDate}T00:00:00.000Z`);
            nextDay.setUTCDate(nextDay.getUTCDate() + 1);

            // Exclusive upper boundary includes the entries end date
            dateFilter.lt = nextDay;
        }

        const where = {
            userId,
            ...(Object.keys(dateFilter).length > 0 && {
                transactionDate: dateFilter
            })
        };

        // Group expenses by category
        const categoryGroups = await prisma.transaction.groupBy({
            by: ["categoryId"],
            where: {
                ...where,
                type: "EXPENSE"
            },
            _sum: {
                amount: true
            }
        });

        // Calculate total expenses
        const totalExpense = categoryGroups.reduce(
            (total, item) => total + Number(item._sum.amount ?? 0), 0
        );

        // Collect category IDs, excluding null
        const categoryIds = categoryGroups
            .map((item) => item.categoryId)
            .filter(Boolean);

        // Fetch category details
        const categories = categoryIds.length > 0
            ? await prisma.category.findMany({
                where: {
                    id: {in: categoryIds},
                    OR: [
                        {userId: null},
                        {userId}
                    ]
                },
                select: {
                    id: true,
                    name: true
                }
            })
            : [];

        // Map category details to expense totals
        const categoryMap = new Map(
            categories.map((category) => [category.id, category.name])
        );
        const breakdown = categoryGroups.map((item) => {
            const amount = Number(item._sum.amount ?? 0);

            return {
                categoryId: item.categoryId,
                categoryName: item.categoryId
                    ? categoryMap.get(item.categoryId) ?? "Uncategorized"
                    : "Uncategorized",
                totalAmount: Number(amount.toFixed(2)),
                percentage: totalExpense > 0
                    ? Number(((amount / totalExpense) * 100).toFixed(2))
                    : 0
            };
        });

        // Highest spending category first
        breakdown.sort((a, b) => b.totalAmount - a.totalAmount);

        return res.status(200).json({
            success: true,
            totalExpense: Number(totalExpense.toFixed(2)),
            categories: breakdown
        });
    } catch (error) {
        console.error("Category analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve category analytics"
        });
    }
};