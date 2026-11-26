import prisma from "../prismaClient.js";
import { success, z } from "zod";

// Transaction validation schema
const createTransactionSchema = z.object({
    amount: z.coerce.number().positive().finite(),
    type: z.enum(["INCOME", "EXPENSE"]),
    description: z.string().trim().max(500).nullable().optional(),
    transactionDate: z.coerce.date().optional(),
    accountId: z.string().uuid(),
    categoryId: z.string().uuid().nullable().optional()
});

// Update validation schema
const updateTransactionSchema = createTransactionSchema
    .partial()
    .refine(
        data => Object.keys(data).length > 0,
        { message: "At least one field is required." }
    );

// Transaction ID validation
const transactionIdSchema = z.string().uuid();

// POST /api/transactions
// Create a new transaction
export const createTransaction = async (req, res) => {
    try {
        const result = createTransactionSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid transaction details",
                errors: result.error.issues
            });
        }

        const {
            amount,
            type,
            description,
            transactionDate,
            accountId,
            categoryId
        } = result.data;

        // Check account ownership
        const account = await prisma.account.findFirst({
            where: {
                id: accountId,
                userId: req.user.id,
                isActive: true
            }
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found or inactive"
            });
        }

        // Check category ownership and transaction type
        if (categoryId) {
            const category = await prisma.category.findFirst({
                where: {
                    id: categoryId,
                    type,
                    OR: [
                        { userId: null },
                        { userId: req.user.id }
                    ]
                }
            });

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "Category not found or does not match transaction type"
                });
            }
        }

        // Create transaction
        const transaction = await prisma.transaction.create({
            data: {
                amount,
                type,
                description,
                transactionDate,
                accountId,
                categoryId: categoryId ?? null,
                userId: req.user.id
            },
            include: {
                account: true,
                category: true
            }
        });

        return res.status(201).json({
            success: true,
            message: "Transaction created successfully",
            transaction
        });

    } catch (error) {
        console.error("Create transaction error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create transaction"
        });
    }
};


// GET /api/transactions
// GET all user transactions

export const getTransactions = async (req, res) => {
    try {
        const {
            startDate, 
            endDate,
            search,
            type,
            categoryId,
            accountId,
            sortBy = "transactionDate",
            sortOrder = "desc"
        } = req.query;

        const where = {userId: req.user.id};

        // Validate and apply date range
        if (startDate || endDate) {
            const dateFilter = {};

            if (startDate) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date. Use YYYY-MM-DD."
                    });
                }

                const start = new Date(`${startDate}T00:00:00.000Z`);

                if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== startDate) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }

                dateFilter.gte = start;
            }

            if (endDate) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date. Use YYYY-MM-DD."
                    });
                }

                const end = new Date(`${endDate}T00:00:00.000Z`);

                if (Number.isNaN(end.getTime()) || end.toISOString().slice(0, 10) !== endDate) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date."
                    });
                }

                dateFilter.lt = new Date(end.getTime() + 86400000);
            }

            if (startDate && endDate && startDate > endDate) {
                return res.status(400).json({
                    success: false,
                    message: "Start date cannot be after end date."
                });
            }

            where.transactionDate = dateFilter;
        }

        // Validate and apply transaction type
        if (type) {
            if (!["INCOME", "EXPENSE"].includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid transaction type."
                });
            }
            
            where.type = type;
        }

        // Validate category ID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (categoryId) {
            if (!uuidRegex.test(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            where.categoryId = categoryId;
        }

        // Validate account ID
        if (accountId) {
            if (!uuidRegex.test(accountId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid account ID."
                });
            }

            where.accountId = accountId;
        }

        // Search description, category name, and account name
        if (search) {
            const searchTerm = search.trim();

            if (searchTerm.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Search cannot exceed 100 characters."
                });
            }

            if (searchTerm) {
                where.OR = [
                    {
                        description: {
                            contains: searchTerm,
                            mode: "insensitive"
                        }
                    },
                    {
                        category: {
                            is: {
                                name: {
                                    contains: searchTerm,
                                    mode: "insensitive"
                                }
                            }
                        }
                    },
                    {
                        account: {
                            is: {
                                name: {
                                    contains: searchTerm,
                                    mode: "insensitive"
                                }
                            }
                        }
                    }
                ];
            }
        }

        // Validate sorting
        const allowedSortFields = ["transactionDate", "amount"];

        if (!allowedSortFields.includes(sortBy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort field."
            });
        }

        if (!["asc", "desc"].includes(sortOrder)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort order."
            });
        }
        
        const transactions = await prisma.transaction.findMany({
            where,
            include: {
                account: true,
                category: true
            },
            orderBy: {
                [sortBy]: sortOrder
            }
        });

        return res.status(200).json({
            success: true,
            count: transactions.length,
            transactions
        });
    } catch (error) {
        console.error("Get transactions errors:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve transactions"
        });
    }
};

// GET /api/transactions/:id
// GET transactions by ID

export const getTransactionById = async (req, res) => {
    try {
        const idResult = transactionIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid transaction ID"
            });
        }

        const transaction = await prisma.transaction.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id
            },
            include: {
                account: true,
                category: true
            }
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: "Transaction not found"
            });
        }

        return res.status(200).json({
            success: true,
            transaction
        });

    } catch (error) {
        console.error("Get transaction error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve transaction"
        });
    }
};

export const updateTransaction = async (req, res) => {
    try {
        const idResult = transactionIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid transaction ID"
            });
        }

        const result = updateTransactionSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid transaction details",
                errors: result.error.issues
            });
        }

        // Find existing transaction belonging to the logged-in user
        const existing = await prisma.transaction.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id
            }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Transaction not found"
            });
        }

        const data = result.data;

        const accountId = data.accountId ?? existing.accountId;
        const type = data.type ?? existing.type;

        const categoryId = Object.hasOwn(data, "categoryId")
            ? data.categoryId
            : existing.categoryId;

        // Validate account if it is being changed
        if (data.accountId) {
            const account = await prisma.account.findFirst({
                where: {
                    id: accountId,
                    userId: req.user.id,
                    isActive: true
                }
            });

            if (!account) {
                return res.status(404).json({
                    success: false,
                    message: "Account not found or inactive"
                });
            }
        }

        // Validate category
        if (categoryId) {
            const category = await prisma.category.findFirst({
                where: {
                    id: categoryId,
                    type,
                    OR: [
                        { userId: null },
                        { userId: req.user.id }
                    ]
                }
            });

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "Category not found or does not match transaction type"
                });
            }
        }

        // Update transaction
        const transaction = await prisma.transaction.update({
            where: {
                id: existing.id
            },
            data,
            include: {
                account: true,
                category: true
            }
        });

        return res.status(200).json({
            success: true,
            message: "Transaction updated successfully",
            transaction
        });

    } catch (error) {
        console.error("Update transaction error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update transaction"
        });
    }
};


// DELETE /api/transactions/:id

export const deleteTransaction = async (req, res) => {
    try {
        const idResult = transactionIdSchema.safeParse(req.params.id);

        if (!idResult.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid transaction ID"
            });
        }

        const transaction = await prisma.transaction.findFirst({
            where: {
                id: idResult.data,
                userId: req.user.id
            }
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: "Transaction not found"
            });
        }

        await prisma.transaction.delete({
            where: {
                id: transaction.id
            }
        });

        return res.status(200).json({
            success: true,
            message: "Transaction deleted successfully"
        });

    } catch (error) {
        console.error("Delete transaction error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete transaction"
        });
    }
};

// GET /api/transactions/summary


export const getTransactionSummary = async (req, res) => {
    try {
        const userId = req.user.id;
        const { startDate, endDate } = req.query;

        let start;
        let end;

        // Default to current month when no dates are supplied
        if (!startDate && !endDate) {
            const now = new Date();

            start = new Date(Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                1
            ));

            end = new Date(Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth() + 1,
                1
            ));
        } else {
            // Validate start date
            if (startDate) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date. Use YYYY-MM-DD."
                    });
                }

                start = new Date(`${startDate}T00:00:00.000Z`);

                if (
                    Number.isNaN(start.getTime()) ||
                    start.toISOString().slice(0, 10) !== startDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }
            }

            // Validate end date
            if (endDate) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date. Use YYYY-MM-DD."
                    });
                }

                const endDay = new Date(`${endDate}T00:00:00.000Z`);

                if (
                    Number.isNaN(endDay.getTime()) ||
                    endDay.toISOString().slice(0, 10) !== endDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date."
                    });
                }

                end = new Date(endDay.getTime() + 86400000);
            }

            if (startDate && endDate && startDate > endDate) {
                return res.status(400).json({
                    success: false,
                    message: "Start date cannot be after end date."
                });
            }
        }

        const dateFilter = {};

        if (start) dateFilter.gte = start;
        if (end) dateFilter.lt = end;

        const selectedPeriodWhere = {
            userId,
            transactionDate: dateFilter
        };

        const [summary, selectedPeriodTotals, accountTotals, accounts] =
            await Promise.all([

                // All-time income and expenses
                prisma.transaction.groupBy({
                    by: ["type"],
                    where: { userId },
                    _sum: { amount: true }
                }),

                // Selected-period income and expenses
                prisma.transaction.groupBy({
                    by: ["type"],
                    where: selectedPeriodWhere,
                    _sum: { amount: true }
                }),

                // All-time account-wise transaction totals
                prisma.transaction.groupBy({
                    by: ["accountId", "type"],
                    where: { userId },
                    _sum: { amount: true }
                }),

                // Active user accounts
                prisma.account.findMany({
                    where: {
                        userId,
                        isActive: true
                    }
                })
            ]);

        const getAmount = (data, type) => Number(
            data.find(item => item.type === type)?._sum.amount ?? 0
        );

        const income = getAmount(summary, "INCOME");
        const expense = getAmount(summary, "EXPENSE");

        const totalIncome = getAmount(selectedPeriodTotals, "INCOME");
        const totalExpense = getAmount(selectedPeriodTotals, "EXPENSE");

        const accountBalances = accounts.map(account => {
            const totals = accountTotals.filter(
                item => item.accountId === account.id
            );

            const accountIncome = getAmount(totals, "INCOME");
            const accountExpense = getAmount(totals, "EXPENSE");

            const currentBalance =
                Number(account.openingBalance) +
                accountIncome -
                accountExpense;

            return {
                accountId: account.id,
                accountName: account.name,
                currency: account.currency,
                openingBalance: Number(account.openingBalance),
                totalIncome: accountIncome,
                totalExpense: accountExpense,
                currentBalance
            };
        });

        const totalOpeningBalance = accounts.reduce(
            (total, account) => total + Number(account.openingBalance),
            0
        );

        const netBalance = totalOpeningBalance + income - expense;

        return res.status(200).json({
            success: true,
            summary: {
                totalOpeningBalance,
                totalIncome,
                totalExpense,
                netBalance
            },
            accountBalances
        });

    } catch (error) {
        console.error("Transaction summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve transaction summary"
        });
    }
};