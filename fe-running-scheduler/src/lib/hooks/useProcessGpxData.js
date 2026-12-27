import { useEffect, useState } from "react";
import { processGpxData } from "@/lib";
import { findDayObjectByDate, readMultipleFiles } from "@/lib/utils";
import { runsApi } from "@/data";
import { toUploadedRunPayload } from "@/lib/journalAdapter";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useNavigate } from "react-router";

export const useProcessGpxData = (runningData, handleSetRun) => {
    const [fileContents, setFileContents] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();
    const queryClient = useQueryClient();

    // This function reads the content of multiple files and sets them to the state
    const handleGpxFileChange = (event) => {
        const readers = readMultipleFiles(event);

        // Wait until all files are read and set the results to fileContents
        Promise.all(readers).then((contents) => setFileContents(contents));
    };

    // Process each file's content once it is updated
    useEffect(() => {
        const controller = new AbortController();
        const signal = controller.signal;

        const processData = async () => {
            setIsLoading(true);
            // runs saved in this loop: "week/day" -> run, as runningData does not change meanwhile
            const saved = {};
            for (const content of fileContents) {
                try {
                    const newRunningData = processGpxData(content);
                    const values = toUploadedRunPayload(newRunningData);
                    // check if the date is within the current calendar
                    const [week, day] = findDayObjectByDate(
                        values.localDate,
                        runningData
                    );
                    if (!week || !day) {
                        toast.error(
                            `${values.localDate} is outside of the current calendar`
                        );
                        continue;
                    }

                    const existing =
                        saved[`${week}/${day}`] ??
                        runningData.weeks[week].days[day];
                    // Check if the day already has a run by at least checking the distance
                    if (
                        existing.distance > 0 &&
                        !window.confirm(
                            `There is already a run on ${values.localDate}. Do you want to overwrite it?`
                        )
                    ) {
                        continue;
                    }

                    const run = existing._id
                        ? await runsApi.update(existing._id, values, signal)
                        : await runsApi.create(
                              { ...values, journalId: runningData._id },
                              signal
                          );
                    saved[`${week}/${day}`] = {
                        _id: run.id,
                        distance: run.distance,
                    };
                    handleSetRun(run);
                    queryClient.invalidateQueries({ queryKey: ["runs"] });
                    queryClient.invalidateQueries({
                        queryKey: ["equipmentList"],
                    });
                    toast.success(
                        `New run from ${values.localDate} added successfully`
                    );
                    // Single uploaded file: directly go to run details modal
                    if (fileContents.length === 1) {
                        navigate(`runs/${week}/${day}/${run.id}`);
                    }
                } catch (error) {
                    toast.error(`Error adding run: ${error.message}`);
                    console.error(error);
                }
            }
            setIsLoading(false);
            setFileContents([]);
        };

        if (fileContents.length > 0) {
            processData();
        }

        return () => {
            controller.abort();
        };
    }, [fileContents]);

    return {
        handleGpxFileChange,
        isLoading,
    };
};
