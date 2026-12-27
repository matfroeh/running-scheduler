import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import * as runs from "../db/repositories/runRepository.js";
import { findJournal } from "../db/repositories/journalRepository.js";

const notFound = () => new ErrorResponse("Run not found", 404);

// Runs can only refer to the user's own journals and equipment
const checkReferences = async (userId, { journalId, equipmentIds }) => {
  if (journalId && !(await findJournal(userId, journalId)))
    throw new ErrorResponse("Journal not found", 400);
  if (equipmentIds?.length && !(await runs.ownsAllEquipment(userId, equipmentIds)))
    throw new ErrorResponse("Equipment not found", 400);
};

export const getRuns = asyncHandler(async (req, res) => {
  res.json(await runs.findRuns(req.userId, req.query));
});

export const getRun = asyncHandler(async (req, res) => {
  const run = await runs.findRun(req.userId, req.params.id);
  if (!run) throw notFound();
  res.json(run);
});

export const createRun = asyncHandler(async (req, res) => {
  await checkReferences(req.userId, req.body);
  res.status(201).json(await runs.createRun(req.userId, req.body));
});

export const updateRun = asyncHandler(async (req, res) => {
  await checkReferences(req.userId, req.body);
  const run = await runs.updateRun(req.userId, req.params.id, req.body);
  if (!run) throw notFound();
  res.json(run);
});

export const deleteRun = asyncHandler(async (req, res) => {
  if (!(await runs.deleteRun(req.userId, req.params.id))) throw notFound();
  res.json({ success: true });
});
