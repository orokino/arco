import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import {
  hasUnseenCompletion,
  resolveThreadListRowStatus,
} from "@t3tools/client-runtime/state/thread-status";
import { threadSearchPullRequests } from "@t3tools/shared/threadPullRequests";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";

export interface AgentFilters {
  readonly status:
    | "unread"
    | "working"
    | "attention"
    | "waiting"
    | "ready"
    | "failed"
    | "offline"
    | null;
  readonly pr: "with" | "without" | null;
  readonly environment: string | null;
  readonly source: string | null;
}

export const NO_AGENT_FILTERS: AgentFilters = {
  status: null,
  pr: null,
  environment: null,
  source: null,
};

export type AgentProviders = ReadonlyMap<
  string,
  ReadonlyMap<string, { readonly displayName: string }>
>;

export function agentSource(thread: EnvironmentThreadShell, providers: AgentProviders): string {
  const instance = thread.runtime?.providerInstanceId ?? thread.modelSelection.instanceId;
  return (
    providers.get(thread.environmentId)?.get(instance)?.displayName.trim() ||
    thread.runtime?.providerName?.trim() ||
    instance
  );
}

// Use the same scoped visit cursor and dismissed-PR rules as the row and thread search.
// Filtering must not fetch transcript details or create subscriptions for hidden rows.
export function matchesAgentFilters(
  thread: EnvironmentThreadShell,
  filters: AgentFilters,
  providers: AgentProviders,
  localVisits: Readonly<Record<string, string>> | null,
): boolean {
  if (filters.environment !== null && filters.environment !== thread.environmentId) return false;
  if (filters.source !== null && filters.source !== agentSource(thread, providers)) return false;
  if (filters.pr !== null) {
    const hasPr = threadSearchPullRequests(thread).length > 0;
    if ((filters.pr === "with") !== hasPr) return false;
  }
  if (filters.status === null) return true;
  const lastVisitedAt = resolveThreadLastVisitedAt(
    thread.lastVisitedAt,
    localVisits?.[scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))],
  );
  const row = { ...thread, lastVisitedAt };
  if (filters.status === "unread") return hasUnseenCompletion(row);
  const status = resolveThreadListRowStatus(row);
  switch (status) {
    case "preparing":
    case "working":
      return filters.status === "working";
    case "approval":
    case "input":
    case "request":
    case "action":
      return filters.status === "attention";
    case "failed":
    case "limited":
      return filters.status === "failed";
    case "connecting":
    case "reconnecting":
    case "offline":
      return filters.status === "offline";
    case "waiting":
    case "ready":
      return filters.status === status;
  }
}
