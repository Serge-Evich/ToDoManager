"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    // Create sample user
    const user = await prisma.user.upsert({
        where: { providerUserId: 'demo_user' },
        update: {},
        create: {
            provider: 'google',
            providerUserId: 'demo_user',
            email: 'demo@example.com',
            displayName: 'Demo User',
            avatarUrl: 'https://via.placeholder.com/150',
        },
    });
    console.log('✓ Created user:', user.id);
    // Create sample lists
    const workList = await prisma.list.create({
        data: {
            userId: user.id,
            title: 'Work Projects',
        },
    });
    const personalList = await prisma.list.create({
        data: {
            userId: user.id,
            title: 'Personal Goals',
        },
    });
    console.log('✓ Created lists');
    // Create sample tasks
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    await prisma.task.createMany({
        data: [
            {
                listId: workList.id,
                userId: user.id,
                title: 'Finish project proposal',
                description: 'Complete Q4 project proposal and send to stakeholders',
                status: 'in_progress',
                priority: 'high',
                dueDate: today,
            },
            {
                listId: workList.id,
                userId: user.id,
                title: 'Review code PR',
                description: 'Review and approve the pending pull request',
                status: 'todo',
                priority: 'medium',
                dueDate: tomorrow,
            },
            {
                listId: workList.id,
                userId: user.id,
                title: 'Overdue task',
                description: 'This task was due yesterday',
                status: 'todo',
                priority: 'high',
                dueDate: yesterday,
            },
            {
                listId: personalList.id,
                userId: user.id,
                title: 'Exercise routine',
                description: 'Morning jog or gym session',
                status: 'todo',
                priority: 'medium',
                dueDate: today,
            },
            {
                listId: personalList.id,
                userId: user.id,
                title: 'Read new book',
                description: 'Read at least 2 chapters this week',
                status: 'todo',
                priority: 'low',
                dueDate: nextWeek,
            },
            {
                listId: personalList.id,
                userId: user.id,
                title: 'Completed task',
                description: 'Already finished',
                status: 'done',
                priority: 'high',
                dueDate: yesterday,
            },
        ],
    });
    console.log('✓ Created sample tasks');
    console.log('\nSeed data created successfully!');
    console.log('Demo user ID:', user.id);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map