import { Router } from "express";
import { db } from "@workspace/db";
import { contactsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateContactBody, DeleteContactParams } from "@workspace/api-zod";
import { getOrCreateSubscription } from "./subscription";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const contacts = await db.query.contactsTable.findMany({
      where: eq(contactsTable.userId, userId),
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    });
    res.json(contacts);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = CreateContactBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  try {
    const sub = await getOrCreateSubscription(userId);
    const existing = await db.query.contactsTable.findMany({
      where: eq(contactsTable.userId, userId),
    });

    if (existing.length >= sub.maxContacts) {
      res.status(400).json({ error: `Contact limit reached (${sub.maxContacts}). Upgrade to premium for more.` });
      return;
    }

    const duplicate = existing.find(c => c.email === parsed.data.email);
    if (duplicate) { res.status(400).json({ error: "Email already exists in contacts" }); return; }

    const [contact] = await db.insert(contactsTable).values({
      userId,
      email: parsed.data.email,
      name: parsed.data.name ?? null,
      provider: parsed.data.provider,
    }).returning();

    res.status(201).json(contact);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = DeleteContactParams.safeParse({ id: req.params.id });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  try {
    const deleted = await db.delete(contactsTable)
      .where(and(eq(contactsTable.id, parsed.data.id), eq(contactsTable.userId, userId)))
      .returning();

    if (deleted.length === 0) { res.status(404).json({ error: "Contact not found" }); return; }
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
