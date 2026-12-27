import { CalendarBar, CalendarBody } from "@/components/CalendarView";
import { Outlet } from "react-router";
import {
    useCalendarLoading,
    useSaveNewSchedule,
    useCalendarViewToggles,
} from "@/lib/hooks";
import { Loading } from "@/components/generic";
import { ErrorPage } from "@/components/misc";
// import { JsonFileHandler } from "@/components/misc";

const CalendarView = () => {
    // Custom hook for toggling the notes and schedule in the calendar view
    const {
        notes,
        hideSchedule,
        isHideScheduleChecked,
        toggleNotes,
        toggleSchedule,
    } = useCalendarViewToggles();

    // Custom hook for loading the schedule and runs; handling the cycling through the calendars based on the information on the order of the calendars fetched by the RootLayout's calendarIndexLoader
    const {
        loading,
        schedule,
        runs,
        errors,
        setters,
        cyclingProps,
        handleAddCalendarToMetaDataList,
    } = useCalendarLoading();

    // console.log("schedule", schedule);
    // console.log("runs", runs);

    // Custom hook for handling saving the newly created schedule
    useSaveNewSchedule(handleAddCalendarToMetaDataList);

    if (errors) {
        return <ErrorPage />;
    }

    return (
        <>
            <CalendarBar
                title={runs?.meta?.title}
                runs={runs}
                handleSetRun={setters.handleSetRun}
                cyclingProps={cyclingProps}
                toggleNotes={toggleNotes}
                toggleSchedule={toggleSchedule}
                isHideScheduleChecked={isHideScheduleChecked}
            />
            <div className="flex-grow min-w-[320px]">
                {loading && <Loading />}
                {/* {!isCalendarListEmpty && !schedule && <Loading />} */}
                {!loading && schedule && (
                    <CalendarBody
                        schedule={schedule}
                        runs={runs}
                        notes={notes}
                        hideSchedule={hideSchedule}
                    />
                )}

                <Outlet
                    context={{
                        runs,
                        schedule,
                        ...setters,
                    }}
                />
                {/* <JsonFileHandler
          schedule={schedule}
          runs={runs}
          calendarTitle={runs?.meta?.title}
        /> */}
            </div>
        </>
    );
};

export default CalendarView;
