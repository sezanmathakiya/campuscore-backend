import "dotenv/config";
import nodemailer from "nodemailer";

export function emailConfigured(): boolean {
    return Boolean(
        process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.SMTP_FROM
    );
}

function transporter() {

    if (!emailConfigured()) {
        throw new Error("SMTP configuration missing");
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        requireTLS: process.env.SMTP_SECURE !== "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 30000
    });
}

export function escapeHtml(value: string): string {

    return value.replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character] ?? character));
}

export function formatDueDate(date: Date): string {

    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date) + " IST";
}

export async function verifyEmailConnection() {
    return transporter().verify();
}

export async function sendTaskReminder(input: {
    email: string;
    username: string;
    title: string;
    dueDate: Date;
}) {

    const name = escapeHtml(input.username);
    const title = escapeHtml(input.title);
    const due = formatDueDate(input.dueDate);

    const overdue = input.dueDate.getTime() < Date.now();

    const status = overdue
        ? "Overdue task"
        : "Upcoming deadline";

    const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif">
<div style="max-width:560px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <div style="background:#1e3a8a;color:white;padding:28px">
        <h1 style="margin:0;font-size:25px">CampusCore</h1>
        <p style="margin-bottom:0">Your study companion</p>
    </div>
    <div style="padding:28px;color:#1e293b">
        <h2>${status}</h2>
        <p>Hello ${name},</p>
        <p>This is a reminder about your study task.</p>
        <div style="background:#f8fafc;padding:20px;border-left:4px solid #2563eb">
            <p><strong>Task:</strong> ${title}</p>
            <p><strong>Due date:</strong> ${due}</p>
        </div>
        <p>Please check your CampusCore dashboard.</p>
        <p>Keep your study schedule on track.</p>
    </div>
    <div style="padding:20px;background:#e2e8f0;text-align:center;color:#475569;font-size:12px">
        CampusCore 1.0 - Automated task reminder
    </div>
</div>
</body>
</html>`;

    return transporter().sendMail({
        from: process.env.SMTP_FROM,
        to: input.email,
        subject: "CampusCore: Task reminder",
        text: [
            `Hello ${input.username},`,
            status,
            `Task: ${input.title}`,
            `Due date: ${due}`,
            "Please check your CampusCore dashboard."
        ].join("\n"),
        html
    });
}

export async function sendAcademicNotification(input: {email:string; title:string; body:string}) {
 return transporter().sendMail({from:process.env.SMTP_FROM,to:input.email,subject:"CampusCore: "+input.title.replace(/[\r\n]/g," "),text:input.body+"\nPlease check your CampusCore dashboard."});
}
