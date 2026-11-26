import defaultCategories from "../constants/defaultCategories.js";
import prisma from "../prismaClient.js";

async function seedDefaultCategories() {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true
            }
        });

        for (const user of users) {
            const result = await prisma.category.createMany({
                data: defaultCategories.map((category) => ({
                    ...category,
                    userId: user.id,
                    isDefault: true
                })),
                skipDuplicates: true
            });

            console.log(
                `${user.email}: ${result.count} categories added`
            );
        }

        console.log("Default category seeding completed!");
    } catch (error) {
        console.error("Seeding error:", error);
    } finally {
        await prisma.$disconnect();
    }
}

seedDefaultCategories();