import { getSecondsAsHoursMinutesSecondsString } from "@/lib/utils";
import { calculateSummariesForOverview, hasExcludedWorkoutType } from "@/lib";

export const calculateWeeklySummary = (scheduleWeek, runningWeek) => {
    const totalDistancePlanned = Object.values(scheduleWeek.days)
        .filter((day) => !hasExcludedWorkoutType(day))
        .reduce((acc, day) => acc + (day.distance || 0), 0);

    const summary = calculateSummariesForOverview(runningWeek);
    return {
        ...summary,
        totalDistancePlanned,
        totalTimeFormatted: getSecondsAsHoursMinutesSecondsString(
            summary.totalTime
        ),
    };
};
