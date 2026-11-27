import Workbench from "../components/workbench/Workbench";
import { getConnections } from "../lib/server/connections";
import { activeTask, issues, openedPrs, reviewItems, seedPlans, workspace } from "../lib/mock-data";

// Reads connection settings (.env.local) per request instead of at build time.
export const dynamic = "force-dynamic";

export default async function Home() {
  return (
    <Workbench
      workspace={workspace}
      connections={await getConnections()}
      jiraIssues={issues}
      seedPlans={seedPlans}
      tasks={{ [activeTask.issueKey]: activeTask }}
      reviewItems={reviewItems}
      openedPrs={openedPrs}
    />
  );
}
