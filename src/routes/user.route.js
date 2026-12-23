import { Router } from "express";
import { userController } from "../controllers/user.controller.js";
import { authController } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
    validateChangePassword,
    validateProfileUpdate,
    validateRoleUpdate,
} from "../validators/user.validator.js";
import { ROLES } from "../constants/roles.js";

const userRouter = Router();

userRouter.get("/me", authenticate, authController.getCurrentAuthUser);
userRouter.get("/", authenticate, authorize(ROLES.ADMIN), userController.listUsers);
userRouter.get(
    "/profile",
    authenticate,
    authorize(ROLES.ADMIN, ROLES.OWNER, ROLES.CUSTOMER),
    userController.getProfile
);
userRouter.patch(
    "/profile",
    authenticate,
    authorize(ROLES.ADMIN, ROLES.OWNER, ROLES.CUSTOMER),
    validate(validateProfileUpdate),
    userController.updateProfile
);
userRouter.post(
    "/change-password",
    authenticate,
    authorize(ROLES.ADMIN, ROLES.OWNER, ROLES.CUSTOMER),
    validate(validateChangePassword),
    userController.changePassword
);
userRouter.patch(
    "/:userId/role",
    authenticate,
    authorize(ROLES.ADMIN),
    validate(validateRoleUpdate),
    userController.updateUserRole
);

export default userRouter;
