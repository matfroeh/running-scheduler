import { hasExcludedWorkoutType } from "@/lib";

// All runs of a week that count for the statistics. A day can have several runs.
const getCountedRuns = (runningWeek) =>
    Object.values(runningWeek.days)
        .flatMap((day) => day.runs)
        .filter((run) => !hasExcludedWorkoutType(run));

const sum = (runs, getValue) =>
    runs.reduce((acc, run) => acc + (getValue(run) || 0), 0);

export const calculateSummariesForOverview = (runningWeek) => {
    const runs = getCountedRuns(runningWeek);
    const totalDistanceRun = sum(runs, (run) => run.distance);
    const totalTime = sum(runs, (run) => run.duration);

    const getTimeWeightedAverage = (name) =>
        runs.some((run) => run[name])
            ? sum(runs, (run) => run[name] * run.duration) / totalTime
            : null;

    return {
        totalDistanceRun,
        totalTime,
        avgPace: parseFloat(totalTime / 60 / totalDistanceRun).toFixed(2),
        avg_hr: getTimeWeightedAverage("avg_hr"),
        avgEffort: getTimeWeightedAverage("effort"),
    };
};
