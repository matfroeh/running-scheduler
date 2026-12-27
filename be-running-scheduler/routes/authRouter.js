import { Router } from "express";
import verifyTokenMiddleware from "../middleware/verifyTokenMiddleware.js";
import demoProtectionMiddleware from "../middleware/demoProtectionMiddleware.js";
import validateJOI from "../middleware/validateJOI.js";
import {
  changePassword,
  deleteMe,
  login,
  logout,
  me,
  signUp,
  updateMe,
} from "../controllers/authController.js";
import {
  changePasswordSchema,
  loginSchema,
  updateUserSchema,
  userSchema,
} from "../joi/userSchema.js";

const authRouter = Router();

authRouter.post("/signup", validateJOI(userSchema), signUp);
authRouter.post("/login", validateJOI(loginSchema), login);
authRouter.get("/logout", logout);
authRouter
  .route("/me")
  .all(verifyTokenMiddleware, demoProtectionMiddleware)
  .get(me)
  .put(validateJOI(changePasswordSchema), changePassword)
  .patch(validateJOI(updateUserSchema), updateMe)
  .delete(deleteMe);

export default authRouter;
