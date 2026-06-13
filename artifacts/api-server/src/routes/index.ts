import { Router, type IRouter } from "express";
import healthRouter from "./health";
import vodafoneRouter from "./vodafone";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/vodafone", vodafoneRouter);

export default router;
