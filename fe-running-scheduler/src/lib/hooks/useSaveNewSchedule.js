import { useEffect } from "react";
import { useActionData, useNavigate } from "react-router";
import { processFormDataFromScheduler } from "@/lib";
import { journalsApi } from "@/data";
import { toJournalPayload, toMeta } from "@/lib/journalAdapter";
import { toast } from "react-toastify";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const useSaveNewSchedule = (handleAddCalendarToMetaDataList) => {
    // Form data from CreateTrainingBlock.jsx
    let createScheduleData = useActionData();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const saveNewSchedule = async () => {
        const newSchedule = processFormDataFromScheduler(createScheduleData);
        const journal = await journalsApi.create(toJournalPayload(newSchedule));
        handleAddCalendarToMetaDataList(toMeta(journal));
    };

    const createNewCalendarMutation = useMutation({
        mutationFn: saveNewSchedule,
        onSuccess: () => {
            queryClient.removeQueries({ queryKey: ["runs"] });
            toast.success("Schedule saved successfully!");
            // Not very elegant, but we need to navigate to the root to refresh the calendar order
            navigate("../");
        },
        onError: (error) => {
            toast.error(`Error saving schedule: ${error.message}`);
        },
    });

    useEffect(() => {
        if (createScheduleData) {
            createNewCalendarMutation.mutate();
            // ToDo: useQuery for CalendarOrder; right now we need to navigate to the root to refresh the calendar order
            // and to set the url to the new calendar
            navigate("../");
        }
        // return () => {
        //   createScheduleData = null;
        // };
    }, [createScheduleData]);
};
