import { journalsApi, runsApi } from "@/data";
import { toRunCalendar } from "@/lib/journalAdapter";

export const overviewLoader = (queryClient) => async () => {
  const query = getAllRunsQuery();
  return (
    queryClient.getQueryData(query.queryKey) ??
    (await queryClient.fetchQuery(query))
  );
};

// Returns one run calendar per journal
export const getAllRunsQuery = () => ({
  queryKey: ["runs"],
  queryFn: async () => {
    const [journals, runs] = await Promise.all([
      journalsApi.list(),
      runsApi.list(),
    ]);
    return journals.map((journal) =>
      toRunCalendar(
        journal,
        runs.filter((run) => run.journalId === journal.id)
      )
    );
  },
});
