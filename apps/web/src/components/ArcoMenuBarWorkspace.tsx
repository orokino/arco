import { useAtomValue } from "@effect/atom-react";
import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { projectScriptCwd } from "@t3tools/shared/projectScripts";
import { useThreadRouteRef } from "../hooks/useThreadRouteTarget";
import { useRemoteOpenState } from "../remoteOpen";
import { useProject, useThreadWorkspace } from "../state/entities";
import { useEnvironment, usePrimaryEnvironmentId } from "../state/environments";
import { hostEnvironmentIdAtom } from "../state/primaryEnvironment";
import { primaryServerKeybindingsAtom } from "../state/server";
import { OpenInPicker } from "./chat/OpenInPicker";
import { shouldShowOpenInPicker } from "./chat/OpenInPicker.logic";

/** File acts on the current thread's checkout, not the last project or a guessed local path. */
export default function ArcoMenuBarWorkspace() {
  const ref = useThreadRouteRef();
  const workspace = useThreadWorkspace(ref);
  const project = useProject(
    ref && workspace ? scopeProjectRef(ref.environmentId, workspace.projectId) : null,
  );
  const environment = useEnvironment(ref?.environmentId ?? null);
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const hostEnvironmentId = useAtomValue(hostEnvironmentIdAtom);
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const remote = useRemoteOpenState(ref?.environmentId ?? null);
  if (!ref || !project || !workspace || project.isScratch || !environment?.serverConfig)
    return null;
  if (
    !shouldShowOpenInPicker({
      activeProjectName: project.title,
      activeThreadEnvironmentId: ref.environmentId,
      primaryEnvironmentId,
      hostEnvironmentId,
      remoteOpenMode: remote.mode,
    })
  )
    return null;
  return (
    <OpenInPicker
      presentation="menu"
      environmentId={ref.environmentId}
      keybindings={keybindings}
      availableEditors={environment.serverConfig.availableEditors}
      openInCwd={projectScriptCwd({
        project: { cwd: project.workspaceRoot },
        worktreePath: workspace.worktreePath,
      })}
    />
  );
}
