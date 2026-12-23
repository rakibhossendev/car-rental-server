import { Router } from "express";
import { favoriteController } from "../controllers/favorite.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { ROLES } from "../constants/roles.js";

const favoriteRouter = Router();

favoriteRouter.post("/", authenticate, authorize(ROLES.CUSTOMER), favoriteController.addFavorite);
favoriteRouter.get("/", authenticate, authorize(ROLES.CUSTOMER), favoriteController.getFavorites);
favoriteRouter.delete("/:id", authenticate, authorize(ROLES.CUSTOMER), favoriteController.removeFavorite);

export default favoriteRouter;
