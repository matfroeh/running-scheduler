import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import {
  createUser,
  deleteUser,
  findUserByEmail,
  updateUser,
} from "../db/repositories/userRepository.js";
import { deleteImage, findImage } from "../db/repositories/imageRepository.js";

const cookieOptions = () => {
  const crossSite = process.env.COOKIE_CROSS_SITE === "true";
  return {
    httpOnly: true,
    sameSite: crossSite ? "None" : "Lax",
    secure: crossSite,
  };
};

const setAuthCookie = (res, user) => {
  const token = jwt.sign(
    { userId: user.id, userRole: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "28d" }
  );
  res.cookie("auth", token, {
    ...cookieOptions(),
    expires: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000), // 28 days
  });
};

const toResponse = (user) => ({
  userId: user.id,
  userName: user.name,
  email: user.email,
  userRole: user.role,
  profileImageId: user.profileImageId,
});

export const signUp = asyncHandler(async (req, res) => {
  const { userName, email, password } = req.body;
  if (await findUserByEmail(email))
    throw new ErrorResponse("User already exists", 400);

  const user = await createUser({
    name: userName,
    email,
    passwordHash: await bcrypt.hash(password, 10),
  });
  setAuthCookie(res, user);
  res.status(201).json({
    success: "User successfully created.",
    data: { userName, email },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new ErrorResponse("Invalid credentials", 401);

  setAuthCookie(res, user);
  res.status(200).json({
    success: "User successfully logged in.",
    data: { userName: user.name, email },
  });
});

export const logout = (req, res) => {
  res
    .clearCookie("auth", cookieOptions())
    .json({ success: "User successfully logged out." });
};

export const me = (req, res) => {
  res.status(200).json(toResponse(req.user));
};

export const updateMe = asyncHandler(async (req, res) => {
  const { userName, email, profileImageId } = req.body;
  const { user, userId } = req;

  if (email && email !== user.email && (await findUserByEmail(email)))
    throw new ErrorResponse("Email is already in use", 400);
  if (profileImageId && !(await findImage(userId, profileImageId)))
    throw new ErrorResponse("Image not found", 400);

  const updated = await updateUser(userId, {
    name: userName,
    email,
    profileImageId,
  });
  // A replaced profile picture is not needed anymore
  if (user.profileImageId && updated.profileImageId !== user.profileImageId)
    await deleteImage(userId, user.profileImageId);
  res.status(200).json(toResponse(updated));
});

export const deleteMe = asyncHandler(async (req, res) => {
  await deleteUser(req.userId);
  res
    .clearCookie("auth", cookieOptions())
    .json({ success: "User deleted successfully" });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!(await bcrypt.compare(currentPassword, req.user.passwordHash)))
    throw new ErrorResponse("Invalid credentials", 401);

  await updateUser(req.userId, {
    passwordHash: await bcrypt.hash(newPassword, 10),
  });
  res.status(200).json({ success: "Password successfully changed." });
});
