import { Router } from "express";
import {
  createEquipment,
  deleteEquipment,
  getEquipment,
  getEquipmentList,
  updateEquipment,
} from "../controllers/equipmentController.js";
import validateJOI from "../middleware/validateJOI.js";
import { createEquipmentSchema, updateEquipmentSchema } from "../joi/equipmentSchema.js";

const equipmentRouter = Router();

equipmentRouter
  .route("/")
  .get(getEquipmentList)
  .post(validateJOI(createEquipmentSchema), createEquipment);
equipmentRouter
  .route("/:id")
  .get(getEquipment)
  .patch(validateJOI(updateEquipmentSchema), updateEquipment)
  .delete(deleteEquipment);

export default equipmentRouter;
