import { Router } from "express";
import { ownerController } from "../controllers/owner.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { validateUpdateCar } from "../validators/car.validator.js";
import { ROLES } from "../constants/roles.js";

const ownerRouter = Router();

ownerRouter.use(authenticate, authorize(ROLES.OWNER));

ownerRouter.get("/cars", ownerController.getMyCars);
ownerRouter.get("/cars/:carId", ownerController.getMyCarDetails);
ownerRouter.patch(
    "/cars/:carId",
    validate((req) => validateUpdateCar(req, { allowOwnerInfo: true })),
    ownerController.updateMyCar
);
ownerRouter.delete("/cars/:carId", ownerController.deleteMyCar);
ownerRouter.get("/bookings", ownerController.getMyCarBookings);

export default ownerRouter;
