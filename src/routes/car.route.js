import { Router } from "express";
import { carController } from "../controllers/car.controller.js";
import { ownerController } from "../controllers/owner.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
    validateCarStatusUpdate,
    validateCreateCar,
    validateUpdateCar,
} from "../validators/car.validator.js";
import { ROLES } from "../constants/roles.js";

const carRouter = Router();

// Public catalog
carRouter.get("/", carController.getPublicCars);

// Owner listing routes (must precede /:carId)
carRouter.get("/my-cars", authenticate, authorize(ROLES.OWNER), carController.getMyCars);
carRouter.post(
    "/",
    authenticate,
    authorize(ROLES.OWNER),
    validate(validateCreateCar),
    carController.createCar
);

// Public availability check for a car's date range
carRouter.get("/:carId/availability", carController.checkAvailability);

// Car details (customer & admin)
carRouter.get(
    "/:carId",
    authenticate,
    authorize(ROLES.CUSTOMER, ROLES.ADMIN),
    carController.getCarDetails
);

// Owner self-management
carRouter.patch(
    "/:carId",
    authenticate,
    authorize(ROLES.OWNER),
    validate((req) => validateUpdateCar(req, { allowOwnerInfo: true })),
    ownerController.updateMyCar
);
carRouter.delete("/:carId", authenticate, authorize(ROLES.OWNER), ownerController.deleteMyCar);

// Admin status moderation
carRouter.patch(
    "/:carId/status",
    authenticate,
    authorize(ROLES.ADMIN),
    validate(validateCarStatusUpdate),
    carController.updateCarStatus
);

export default carRouter;
