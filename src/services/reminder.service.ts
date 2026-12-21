import { prisma } from "../config/database.js";
import {
    emailConfigured,
    sendTaskReminder
} from "./email.service.js";

let running = false;

export async function findDueReminders(
    now = new Date(),
    ownerId?: string
) {

    return prisma.tasks.findMany({
        where: {
            ...(ownerId ? { owner_id: ownerId } : {}),
            reminder_sent: false,
            status: { not: "completed" },
            due_date: {
                not: null,
                lte: new Date(
                    now.getTime() + 86400000
                )
            }
        },
        orderBy: [
            { due_date: "asc" },
            { id: "asc" }
        ],
        take: 50,
        select: {
            id: true,
            owner_id: true,
            title: true,
            due_date: true,
            users: {
                select: {
                    email: true,
                    username: true
                }
            }
        }
    });
}

type ReminderTask = Awaited<
    ReturnType<typeof findDueReminders>
>[number];

type Sender = typeof sendTaskReminder;

export async function deliverReminder(
    task: ReminderTask,
    sender: Sender = sendTaskReminder
) {

    if (!task.due_date) return false;

    const claimedAt = new Date();

    // Atomic database claim prevents simultaneous workers
    // from claiming the same unchanged task.

    const claim = await prisma.tasks.updateMany({
        where: {
            id: task.id,
            owner_id: task.owner_id,
            reminder_sent: false,
            status: { not: "completed" },
            due_date: task.due_date
        },
        data: {
            reminder_sent: true,
            reminder_sent_at: claimedAt
        }
    });

    if (claim.count !== 1) return false;

    try {

        const result = await sender({
            email: task.users.email,
            username: task.users.username,
            title: task.title,
            dueDate: task.due_date
        });

        if (!result.accepted?.length) {
            throw new Error("Email not accepted");
        }

        return true;

    } catch (error) {

        // Release only this exact claim after a send error.
        await prisma.tasks.updateMany({
            where: {
                id: task.id,
                owner_id: task.owner_id,
                due_date: task.due_date,
                reminder_sent: true,
                reminder_sent_at: claimedAt
            },
            data: {
                reminder_sent: false,
                reminder_sent_at: null
            }
        });

        throw error;
    }
}

export async function runReminders() {

    if (
        running ||
        process.env.REMINDER_ENABLED !== "true" ||
        !emailConfigured()
    ) {
        return { skipped: true, sent: 0, failed: 0 };
    }

    running = true;

    let sent = 0;
    let failed = 0;

    try {

        const tasks = await findDueReminders();

        for (const task of tasks) {

            try {
                if (await deliverReminder(task)) {
                    sent++;
                }
            } catch {
                failed++;
                console.error("Reminder delivery failed");
            }
        }

        return { skipped: false, sent, failed };

    } finally {
        running = false;
    }
}
