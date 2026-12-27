import { journalsApi } from "@/data";
import { toMeta } from "@/lib/journalAdapter";

// Loads only the titles and dates of all journals, in order to find the current calendar
// which should be displayed first and to know the order of the calendars for the cycling logic
export const calendarIndexLoader = async () => {
  try {
    return (await journalsApi.list()).map(toMeta);
  } catch (error) {
    console.error(error);
    return null;
  }
};
