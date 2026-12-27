import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/ErrorResponse.js";
import * as workouts from "../db/repositories/workoutRepository.js";
import { findJournal } from "../db/repositories/journalRepository.js";

const notFound = () => new ErrorResponse("Workout not found", 404);

const checkJournal = async (userId, { journalId }) => {
  if (journalId && !(await findJournal(userId, journalId)))
    throw new ErrorResponse("Journal not found", 400);
};

export const getWorkouts = asyncHandler(async (req, res) => {
  res.json(await workouts.findWorkouts(req.userId, req.query));
});

export const getWorkout = asyncHandler(async (req, res) => {
  const workout = await workouts.findWorkout(req.userId, req.params.id);
  if (!workout) throw notFound();
  res.json(workout);
});

export const createWorkout = asyncHandler(async (req, res) => {
  await checkJournal(req.userId, req.body);
  res.status(201).json(await workouts.createWorkout(req.userId, req.body));
});

export const updateWorkout = asyncHandler(async (req, res) => {
  await checkJournal(req.userId, req.body);
  const workout = await workouts.updateWorkout(req.userId, req.params.id, req.body);
  if (!workout) throw notFound();
  res.json(workout);
});

export const deleteWorkout = asyncHandler(async (req, res) => {
  if (!(await workouts.deleteWorkout(req.userId, req.params.id)))
    throw notFound();
  res.json({ success: true });
});
