import { Router } from "express";
import { analyticsController } from "../controllers/analytics.controller.js";
import { authenticate } from "../middleware/authenticate.js";

const analyticsRouter = Router();

analyticsRouter.get("/dashboard-stats", authenticate, analyticsController.getDashboardStats);

export default analyticsRouter;
