import "dotenv/config";
import { prisma } from "../config/database.js";
import { runReminders } from "../services/reminder.service.js";
import {
    emailConfigured,
    verifyEmailConnection
} from "../services/email.service.js";

import { queueAcademicAlerts, deliverAcademicNotifications } from "../services/academic-notification.service.js";

let stopping = false;

async function main() {

    if (process.env.REMINDER_ENABLED !== "true") {
        console.log("Reminder worker disabled");
        return;
    }

    if (!emailConfigured()) {
        throw new Error("SMTP configuration missing");
    }

    await prisma.$connect();
    await verifyEmailConnection();

    console.log("Reminder worker started");

    const configured = Number(
        process.env.REMINDER_INTERVAL_MS || 60000
    );

    const interval = Number.isFinite(configured)
        ? Math.max(60000, configured)
        : 60000;

    while (!stopping) {

        try {
            const result = await runReminders();
            console.log("Reminder cycle:", result);
            if (process.env.ACADEMIC_NOTIFICATIONS_ENABLED === "true" && process.env.NODE_ENV !== "test") {
                await queueAcademicAlerts();
                console.log("Academic notification cycle:", await deliverAcademicNotifications());
            }
        } catch {
            console.error("Reminder cycle failed");
        }

        if (!stopping) {
            await new Promise(resolve =>
                setTimeout(resolve, interval)
            );
        }
    }
}

process.on("SIGINT", () => {
    stopping = true;
});

process.on("SIGTERM", () => {
    stopping = true;
});

main()
    .catch(error => {
        console.error("Worker failed:", error.name);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
