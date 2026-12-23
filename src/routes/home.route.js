import { Router } from "express";
import { homeController } from "../controllers/home.controller.js";

const homeRouter = Router();

homeRouter.get("/", homeController.healthCheck);
homeRouter.get("/api/home-data", homeController.getHomeData);

export default homeRouter;
