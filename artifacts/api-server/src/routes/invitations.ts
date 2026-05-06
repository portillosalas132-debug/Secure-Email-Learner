import { Router } from "express";
import { db } from "@workspace/db";
import { invitationsTable, contactsTable } from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";
import { SendInvitationsBody, GetInvitationsQueryParams } from "@workspace/api-zod";
import { getOrCreateSubscription } from "./subscription";
import nodemailer from "nodemailer";

const router = Router();

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function getTodaySentCount(userId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const result = await db.select({ count: sql<number>`count(*)::int` })
    .from(invitationsTable)
    .where(and(
      eq(invitationsTable.userId, userId),
      eq(invitationsTable.status, "sent"),
      gte(invitationsTable.sentAt, startOfDay),
    ));
  return result[0]?.count ?? 0;
}

router.get("/stats", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const sub = await getOrCreateSubscription(userId);
    const sentToday = await getTodaySentCount(userId);
    const totalContacts = await db.$count(contactsTable, eq(contactsTable.userId, userId));
    const totalSentAllTime = await db.$count(invitationsTable,
      and(eq(invitationsTable.userId, userId), eq(invitationsTable.status, "sent")));

    res.json({
      sentToday,
      dailyLimit: sub.dailyEmailLimit,
      remaining: Math.max(0, sub.dailyEmailLimit - sentToday),
      totalContacts,
      maxContacts: sub.maxContacts,
      totalSentAllTime,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = GetInvitationsQueryParams.safeParse(req.query);
  const { limit, offset } = parsed.success ? parsed.data : { limit: 50, offset: 0 };

  try {
    const invitations = await db.query.invitationsTable.findMany({
      where: eq(invitationsTable.userId, userId),
      orderBy: (t, { desc }) => [desc(t.sentAt)],
      limit,
      offset,
    });
    res.json(invitations);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = SendInvitationsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  const { recipients, subject, message } = parsed.data;

  try {
    const sub = await getOrCreateSubscription(userId);
    const sentToday = await getTodaySentCount(userId);
    const remaining = sub.dailyEmailLimit - sentToday;

    if (remaining <= 0) {
      res.status(400).json({ error: `Daily limit of ${sub.dailyEmailLimit} reached. Upgrade to premium for more.` });
      return;
    }

    const toSend = recipients.slice(0, remaining);
    const details: { email: string; status: "sent" | "failed"; error?: string | null }[] = [];

    const hasSmtp = process.env.SMTP_USER && process.env.SMTP_PASS;
    const transporter = hasSmtp ? getTransporter() : null;

    for (const email of toSend) {
      try {
        if (transporter) {
          await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: email,
            subject,
            text: message,
            html: `<div style="font-family:sans-serif;max-width:600px;margin:auto"><p>${message.replace(/\n/g, "<br>")}</p></div>`,
          });
        }
        await db.insert(invitationsTable).values({ userId, recipientEmail: email, subject, message, status: "sent" });
        details.push({ email, status: "sent" });
      } catch (emailErr) {
        const errMsg = emailErr instanceof Error ? emailErr.message : "Failed to send";
        await db.insert(invitationsTable).values({ userId, recipientEmail: email, subject, message, status: "failed", errorMessage: errMsg });
        details.push({ email, status: "failed", error: errMsg });
      }
    }

    const sent = details.filter(d => d.status === "sent").length;
    const failed = details.filter(d => d.status === "failed").length;
    res.json({ sent, failed, remaining: Math.max(0, remaining - sent), details });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
