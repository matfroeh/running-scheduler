import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import { resizeImage } from "../utils/resizeImage.js";
import {
  createImage,
  deleteImage,
  findImage,
} from "../db/repositories/imageRepository.js";

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ErrorResponse("Please upload a file", 400);

  let data;
  try {
    data = await resizeImage(req.file.buffer, 640, null);
  } catch {
    throw new ErrorResponse("The file is not a supported image", 400);
  }
  const image = await createImage(req.userId, {
    name: req.body.name,
    contentType: "image/jpeg", // resizeImage always converts to jpeg
    data,
  });
  res.status(201).json(image);
});

// Sends the image itself, so it can be used directly as <img src>
export const getImage = asyncHandler(async (req, res) => {
  const image = await findImage(req.userId, req.params.id);
  if (!image) throw new ErrorResponse("Image not found", 404);
  res
    .set({
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=86400",
      // the dev server of the frontend runs on another port
      "Cross-Origin-Resource-Policy": "same-site",
    })
    .send(image.data);
});

export const removeImage = asyncHandler(async (req, res) => {
  if (!(await deleteImage(req.userId, req.params.id)))
    throw new ErrorResponse("Image not found", 404);
  res.status(200).json({ success: true });
});
