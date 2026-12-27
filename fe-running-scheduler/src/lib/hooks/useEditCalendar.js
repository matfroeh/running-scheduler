// custom hook to edit calendar title and delete calendar
import { useState } from "react";
import { journalsApi } from "@/data";
import { journalQueryKey } from "./useCalendarLoading";
import { useOutletContext, useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

export const useEditCalendar = () => {
    const navigate = useNavigate();
    const { schedule } = useOutletContext();
    const [title, setTitle] = useState(schedule?.meta?.title);
    const calendarId = schedule?._id;

    const queryClient = useQueryClient();

    const handleChange = (e) => {
        setTitle(e.target.value);
    };

    const updateCalendarTitleMutation = useMutation({
        mutationFn: async () => {
            if (!title) throw new Error("Title cannot be empty!");
            return journalsApi.update(calendarId, { title });
        },
        onError: (error) => {
            toast.error(`Error updating title: ${error.message}`);
        },
        onSuccess: (journal) => {
            queryClient.setQueryData(
                journalQueryKey(calendarId),
                (prev) => prev && { ...prev, ...journal }
            );
            queryClient.invalidateQueries({ queryKey: ["runs"] });
            toast.success("Title updated successfully!");
            navigate(-1);
        },
    });

    // returns false if the user cancels
    const deleteCalendar = async () => {
        const confirmed =
            window.confirm(
                `Are you sure you want to delete the Calendar ${title}?`
            ) &&
            window.confirm(
                `Please confirm that you want to delete the complete Calendar ${title} including the running and schedule data contained therein. This action cannot be undone.`
            );
        if (!confirmed) return false;
        await journalsApi.remove(calendarId);
        return true;
    };

    const deleteCalendarMutation = useMutation({
        mutationFn: deleteCalendar,
        onError: (error) => {
            toast.error(`Error deleting calendar: ${error.message}`);
        },
        onSuccess: (deleted) => {
            if (!deleted) return;
            toast.success("Calendar deleted successfully!");
            // navigate to root as url needs to be updated, else it would remain on the deleted calendarId
            navigate("/");
            queryClient.removeQueries({ queryKey: journalQueryKey(calendarId) });
            queryClient.removeQueries({ queryKey: ["runs"] });
            queryClient.invalidateQueries({ queryKey: ["equipmentList"] });
        },
    });

    return {
        handleChange,
        updateCalendarTitleMutation,
        deleteCalendarMutation,
        title,
    };
};
