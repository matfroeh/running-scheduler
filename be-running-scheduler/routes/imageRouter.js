import { Router } from "express";
import multer from "multer";
import {
  getImage,
  removeImage,
  uploadImage,
} from "../controllers/imageController.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const imageRouter = Router();

imageRouter.post("/", upload.single("image"), uploadImage);
imageRouter.route("/:id").get(getImage).delete(removeImage);

export default imageRouter;
