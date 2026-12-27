import { useState, useCallback, useMemo } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { journalsApi } from "@/data";
import { toCalendars } from "@/lib/journalAdapter";

export const journalQueryKey = (journalId) => ["journal", journalId];

// This hook is used to load the schedule and runs data for the calendar view and to handle the cycling through the calendars
export const useCalendarLoading = () => {
  // carries the information about the order of the calendars fetched by the RootLayout's calendarIndexLoader and of the currentIndex, which is the index of the calendar that encloses today's date
  const { calendarIndexList, currentIndex, handleAddCalendarToMetaDataList } = useOutletContext();
  const { calendarId } = useParams();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [calendarIndex, setCalendarIndex] = useState(
    calendarIndexList.indexOf(calendarId) !== -1
      ? calendarIndexList.indexOf(calendarId)
      : currentIndex
  );

  // The cache holds the journal as delivered by the API: { ..., runs: [], workouts: [] }
  const {
    data: journal,
    isLoading: loading,
    error: errors,
  } = useQuery({
    queryKey: journalQueryKey(calendarId),
    queryFn: () => journalsApi.get(calendarId),
    enabled: !!calendarId, // Only fetch when calendarId is available
  });

  const { schedule, runs } = useMemo(
    () => (journal ? toCalendars(journal) : {}),
    [journal]
  );

  const showCurrentCalendar = useCallback(() => {
    if (calendarIndex === currentIndex) {
      return;
    }
    setCalendarIndex(currentIndex);
    navigate(`/auth/calendar/${calendarIndexList[currentIndex]}`);
  }, [calendarIndex, currentIndex, calendarIndexList, navigate]);

  const showPreviousCalendar = useCallback(() => {
    if (calendarIndex > 0) {
      setCalendarIndex(calendarIndex - 1);
      navigate(`/auth/calendar/${calendarIndexList[calendarIndex - 1]}`);
    }
  }, [calendarIndex, calendarIndexList, navigate]);

  const showNextCalendar = useCallback(() => {
    if (calendarIndex < calendarIndexList.length - 1) {
      setCalendarIndex(calendarIndex + 1);
      navigate(`/auth/calendar/${calendarIndexList[calendarIndex + 1]}`);
    }
  }, [calendarIndex, calendarIndexList, navigate]);

  // Updates one list ("runs" or "workouts") of the cached journal
  const updateList = useCallback(
    (list, update) =>
      queryClient.setQueryData(
        journalQueryKey(calendarId),
        (prev) => prev && { ...prev, [list]: update(prev[list]) }
      ),
    [queryClient, calendarId]
  );

  // Setter functions for the runs and workouts returned by the API after saving
  const setters = useMemo(() => {
    const save = (list) => (entry) =>
      updateList(list, (prev) => [
        ...prev.filter((item) => item.id !== entry.id),
        entry,
      ]);
    const remove = (list) => (id) =>
      updateList(list, (prev) => prev.filter((item) => item.id !== id));
    return {
      handleSetRun: save("runs"),
      handleRemoveRun: remove("runs"),
      handleSetWorkout: save("workouts"),
      handleRemoveWorkout: remove("workouts"),
    };
  }, [updateList]);

  return {
    loading,
    schedule,
    runs,
    setters,
    errors,
    cyclingProps: {
      showCurrentCalendar,
      showPreviousCalendar,
      showNextCalendar,
      calendarIndex,
      calendarSize: calendarIndexList.length,
      currentIndex,
    },
    handleAddCalendarToMetaDataList,
  };
};
