import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import * as journals from "../db/repositories/journalRepository.js";
import { findRunsByJournal } from "../db/repositories/runRepository.js";
import { findWorkouts } from "../db/repositories/workoutRepository.js";

const notFound = () => new ErrorResponse("Journal not found", 404);

const withEntries = async (userId, journal) => ({
  ...journal,
  runs: await findRunsByJournal(userId, journal.id),
  workouts: await findWorkouts(userId, { journalId: journal.id }),
});

export const getJournals = asyncHandler(async (req, res) => {
  res.json(await journals.findJournals(req.userId));
});

export const getJournal = asyncHandler(async (req, res) => {
  const journal = await journals.findJournal(req.userId, req.params.id);
  if (!journal) throw notFound();
  res.json(await withEntries(req.userId, journal));
});

export const createJournal = asyncHandler(async (req, res) => {
  const journal = await journals.createJournal(req.userId, req.body);
  res.status(201).json(await withEntries(req.userId, journal));
});

export const updateJournal = asyncHandler(async (req, res) => {
  const journal = await journals.updateJournal(req.userId, req.params.id, req.body);
  if (!journal) throw notFound();
  res.json(journal);
});

export const deleteJournal = asyncHandler(async (req, res) => {
  if (!(await journals.deleteJournal(req.userId, req.params.id)))
    throw notFound();
  res.json({ success: true });
});
