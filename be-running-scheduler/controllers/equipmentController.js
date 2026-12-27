import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import * as equipment from "../db/repositories/equipmentRepository.js";
import { findImage } from "../db/repositories/imageRepository.js";

const notFound = () => new ErrorResponse("Equipment not found", 404);

const checkImage = async (userId, { imageId }) => {
  if (imageId && !(await findImage(userId, imageId)))
    throw new ErrorResponse("Image not found", 400);
};

export const getEquipmentList = asyncHandler(async (req, res) => {
  res.json(await equipment.findEquipmentList(req.userId));
});

export const getEquipment = asyncHandler(async (req, res) => {
  const item = await equipment.findEquipment(req.userId, req.params.id);
  if (!item) throw notFound();
  res.json(item);
});

export const createEquipment = asyncHandler(async (req, res) => {
  await checkImage(req.userId, req.body);
  res.status(201).json(await equipment.createEquipment(req.userId, req.body));
});

export const updateEquipment = asyncHandler(async (req, res) => {
  await checkImage(req.userId, req.body);
  const item = await equipment.updateEquipment(req.userId, req.params.id, req.body);
  if (!item) throw notFound();
  res.json(item);
});

export const deleteEquipment = asyncHandler(async (req, res) => {
  if (!(await equipment.deleteEquipment(req.userId, req.params.id)))
    throw notFound();
  res.json({ success: true });
});
