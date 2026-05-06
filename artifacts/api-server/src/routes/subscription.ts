import { Router } from "express";
import { db } from "@workspace/db";
import { subscriptionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpgradeSubscriptionBody } from "@workspace/api-zod";

const router = Router();

export async function getOrCreateSubscription(userId: string) {
  let sub = await db.query.subscriptionsTable.findFirst({
    where: eq(subscriptionsTable.userId, userId),
  });
  if (!sub) {
    const [created] = await db.insert(subscriptionsTable).values({
      userId,
      plan: "free",
      maxContacts: 5,
      dailyEmailLimit: 50,
      toolsAccess: "basic",
    }).returning();
    sub = created;
  }
  return sub!;
}

router.get("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const sub = await getOrCreateSubscription(userId);
    res.json(sub);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = UpgradeSubscriptionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  const { plan, durationMonths } = parsed.data;

  try {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

    const existing = await db.query.subscriptionsTable.findFirst({
      where: eq(subscriptionsTable.userId, userId),
    });

    let sub;
    if (existing) {
      [sub] = await db.update(subscriptionsTable)
        .set({ plan, maxContacts: 15, dailyEmailLimit: 500, toolsAccess: "full", expiresAt })
        .where(eq(subscriptionsTable.userId, userId))
        .returning();
    } else {
      [sub] = await db.insert(subscriptionsTable).values({
        userId, plan, maxContacts: 15, dailyEmailLimit: 500, toolsAccess: "full", expiresAt,
      }).returning();
    }

    res.json(sub);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
