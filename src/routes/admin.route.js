import { Router } from "express";
import { adminController } from "../controllers/admin.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { validateCarStatusUpdate, validateUpdateCar } from "../validators/car.validator.js";
import { ROLES } from "../constants/roles.js";

const adminRouter = Router();

adminRouter.use(authenticate, authorize(ROLES.ADMIN));

adminRouter.get("/users", adminController.getAllUsers);
adminRouter.get("/cars", adminController.getAllCars);
adminRouter.patch("/cars/:carId/status", validate(validateCarStatusUpdate), adminController.updateCarStatus);
adminRouter.patch(
    "/cars/:carId",
    validate((req) => validateUpdateCar(req, { allowOwnerInfo: false })),
    adminController.updateCar
);
adminRouter.delete("/cars/:carId", adminController.deleteCar);
adminRouter.get("/bookings", adminController.getAllBookings);
adminRouter.get("/payments", adminController.getAllPayments);

export default adminRouter;
