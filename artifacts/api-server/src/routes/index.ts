import { Router, type IRouter } from "express";
import healthRouter from "./health";
import subscriptionRouter from "./subscription";
import contactsRouter from "./contacts";
import invitationsRouter from "./invitations";
import toolsRouter from "./tools";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/subscription", subscriptionRouter);
router.use("/contacts", contactsRouter);
router.use("/invitations", invitationsRouter);
router.use("/tools", toolsRouter);

export default router;
