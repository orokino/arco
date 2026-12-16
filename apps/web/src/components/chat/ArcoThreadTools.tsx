import { useGT, plural, part } from "gt-react";
import {
  FilesIcon,
  GlobeIcon,
  MessageCircleIcon,
  FileDiffIcon,
  EllipsisIcon,
  SquareTerminalIcon,
} from "lucide-react";
import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import type { EnvironmentId } from "@t3tools/contracts";
import { vcsEnvironment } from "../../state/vcs";
import { useTheme } from "../../hooks/useTheme";
import { MiddleTruncate } from "../ui/middle-truncate";
import { PierreEntryIcon } from "./PierreEntryIcon";

/** Read-only snapshot of the workspace, never attribution to a specific agent turn. */
export function ArcoWorkingChanges({
  environmentId,
  cwd,
  onReview,
}: {
  environmentId: EnvironmentId;
  cwd: string;
  onReview: () => void;
}) {
  const gt = useGT();
  const { resolvedTheme } = useTheme();
  const result = useAtomValue(
    vcsEnvironment.status({
      environmentId,
      input: { cwd, includeRemote: false, omitWorkingTreeFiles: false },
    }),
  );
  const data = AsyncResult.getOrElse(result, () => null);
  if (!data?.hasWorkingTreeChanges) return null;
  if (data.workingTree.files.length === 0 && !data.workingTree.fileCount) return null;
  const tree = data.workingTree;
  const count = tree.fileCount ?? tree.files.length;
  const shown = tree.files.slice(0, 4);
  const remaining = Math.max(0, count - shown.length);
  const label = gt`${plural(
    { count },
    { one: part`${{ count }} file changed`, other: part`${{ count }} files changed` },
  )}`;
  return (
    <div className="chat-content-lane">
      <section aria-label={gt`Working tree changes`} data-arco-ui="working-changes">
        <div data-arco-ui="working-changes-header" className="text-sm">
          <span>{label}</span>
          <button type="button" onClick={onReview} aria-label={gt`Review working tree changes`}>
            {gt`Review`}
          </button>
        </div>
        <ul className="text-sm">
          {shown.map(({ path, insertions, deletions }) => (
            <li key={path}>
              <span aria-hidden className="ms-0.5 shrink-0">
                <PierreEntryIcon pathValue={path} kind="file" theme={resolvedTheme} />
              </span>
              <MiddleTruncate className="flex-1" value={path} />
              {insertions > 0 ? (
                <span data-arco-ui="added" className="text-xs tabular-nums">
                  +{insertions}
                </span>
              ) : null}
              {deletions > 0 ? (
                <span data-arco-ui="removed" className="text-xs tabular-nums">
                  -{deletions}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        {remaining > 0 || tree.filesOmitted ? (
          <button
            type="button"
            onClick={onReview}
            data-arco-ui="working-changes-more"
            className="flex min-h-7 max-w-full items-center gap-1.5 text-sm"
            aria-description={gt`Review working tree changes`}
          >
            <EllipsisIcon aria-hidden />
            {remaining > 0 ? gt`Show ${{ remaining }} more` : gt`Show all changes`}
          </button>
        ) : null}
      </section>
    </div>
  );
}

type Props = {
  project: string;
  status: ReturnType<typeof vcsEnvironment.status> | null;
  terminalCount: number;
  onFiles: () => void;
  onChanges: (() => void) | null;
  onTerminal: (() => void) | null;
  onBrowser: (() => void) | null;
  onSideChat: (() => void) | null;
};

// Keep file-count updates out of the parent ChatView render, using its shared status source.
function ChangeCounts({ status }: { status: NonNullable<Props["status"]> }) {
  const data = AsyncResult.getOrElse(useAtomValue(status), () => null);
  if (!data?.hasWorkingTreeChanges) return null;
  return (
    <>
      <span data-arco-ui="added">+{data.workingTree.insertions}</span>
      <span data-arco-ui="removed">−{data.workingTree.deletions}</span>
    </>
  );
}

export function ArcoChanges({
  status,
  onChanges,
  compact = false,
}: Pick<Props, "status" | "onChanges"> & { compact?: boolean }) {
  const gt = useGT();
  if (!onChanges) return null;
  return (
    <button type="button" onClick={onChanges} data-arco-ui={compact ? "change-chip" : undefined}>
      {compact ? null : <FileDiffIcon />}
      {gt`Changes`}
      {status ? <ChangeCounts status={status} /> : null}
    </button>
  );
}

/** Shortcuts to the same actions as the stock tab strip. Never start a tool on render. */
export function ArcoThreadTools(props: Props) {
  const gt = useGT();
  return (
    <aside data-arco-ui="tools" aria-label={gt`Workspace tools`}>
      <p className="truncate" dir="auto">{gt`On ${{ project: props.project }}`}</p>
      <button type="button" onClick={props.onFiles}>
        <FilesIcon />
        {gt`Files`}
      </button>
      <ArcoChanges status={props.status} onChanges={props.onChanges} />
      {props.onTerminal && (
        <button type="button" onClick={props.onTerminal}>
          <SquareTerminalIcon />
          {props.terminalCount === 0
            ? gt`Terminal`
            : props.terminalCount === 1
              ? gt`1 Terminal`
              : gt`${{ count: props.terminalCount }} Terminals`}
        </button>
      )}
      {props.onBrowser && (
        <button type="button" onClick={props.onBrowser}>
          <GlobeIcon />
          {gt`Browser`}
        </button>
      )}
      {props.onSideChat && (
        <button type="button" onClick={props.onSideChat}>
          <MessageCircleIcon />
          {gt`Side Chat`}
        </button>
      )}
    </aside>
  );
}
