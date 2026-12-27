import jwt from "jsonwebtoken";
import ErrorResponse from "../utils/ErrorResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { findUserById } from "../db/repositories/userRepository.js";

const readUserId = (req) => {
  const token = req.headers.cookie
    ?.split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("auth="))
    ?.slice("auth=".length);
  try {
    return jwt.verify(token, process.env.JWT_SECRET).userId;
  } catch {
    return undefined;
  }
};

const verifyTokenMiddleware = asyncHandler(async (req, res, next) => {
  const userId = readUserId(req);
  // Also rejects sessions of deleted users
  const user = userId && (await findUserById(userId));
  if (!user) throw new ErrorResponse("Unauthorized", 401);

  req.user = user;
  req.userId = user.id;
  req.userRole = user.role;
  next();
});

export default verifyTokenMiddleware;
