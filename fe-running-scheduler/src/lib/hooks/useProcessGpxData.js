import { useEffect, useState } from "react";
import { processGpxData } from "@/lib";
import { findDayObjectByDate, readMultipleFiles } from "@/lib/utils";
import { runsApi } from "@/data";
import { toUploadedRunPayload } from "@/lib/journalAdapter";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useNavigate } from "react-router";

// The backend stores start times without milliseconds
const toSeconds = (date) => Math.floor(new Date(date).getTime() / 1000);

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
            // ids of the runs saved in this loop by start time, as runningData does not change meanwhile
            const saved = new Map();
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

                    // The same start time means that this run was uploaded before
                    const startTime = toSeconds(values.startedAt);
                    const existingId =
                        saved.get(startTime) ??
                        runningData.weeks[week].days[day].runs.find(
                            (run) => toSeconds(run.startedAt) === startTime
                        )?._id;
                    if (
                        existingId &&
                        !window.confirm(
                            `This run from ${values.localDate} was already uploaded. Do you want to overwrite it including your notes?`
                        )
                    ) {
                        continue;
                    }

                    const run = existingId
                        ? await runsApi.update(existingId, values, signal)
                        : await runsApi.create(
                              { ...values, journalId: runningData._id },
                              signal
                          );
                    saved.set(startTime, run.id);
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
