import { createResource } from "./http";

export const journalsApi = createResource("/journals");
export const runsApi = createResource("/runs");
export const workoutsApi = createResource("/workouts");
export const equipmentApi = createResource("/equipment");
