import prisma from "./prismaClient.js";

async function main() {
    try {
        const users = await prisma.user.count();
        const accounts = await prisma.account.count();
        const categories = await prisma.category.count();
        const transactions = await prisma.transaction.count();

        console.log("Database verification successful!");
        console.log("Users:", users);
        console.log("Accounts:", accounts);
        console.log("Categories:", categories);
        console.log("Transactions:", transactions);
    } catch (error) {
        console.error("Database connection failed:");
        console.error(error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

main();