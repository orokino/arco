import { useRef, type RefObject } from "react";
import { useGT } from "gt-react";
import { AtSignIcon, FolderIcon, PaperclipIcon, PlusIcon, SlashIcon } from "lucide-react";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxTrigger,
} from "../ui/combobox";
import { composerFloatingLayerProps } from "./composerEventScope";

interface ContextAction {
  value: string;
  label: string;
  description: string;
  icon: typeof AtSignIcon;
  run: () => void;
  /** A native chooser needs the original user gesture. Editors wait for focus restoration. */
  native?: boolean;
}

export function ArcoComposerContext({
  anchor,
  draft,
  onFiles,
  onFolder,
  onMention,
  onSkills,
}: {
  anchor: RefObject<HTMLDivElement | null>;
  draft: boolean;
  onFiles: () => void;
  onFolder?: (() => void) | undefined;
  onMention?: (() => void) | undefined;
  onSkills?: (() => void) | undefined;
}) {
  const gt = useGT();
  const search = useRef<HTMLInputElement>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  const rows: ContextAction[] = [];
  if (onSkills) {
    rows.push({
      value: "skills",
      label: gt`Skills and commands`,
      description: gt`Search the active provider's slash commands`,
      icon: SlashIcon,
      run: onSkills,
    });
  }
  if (onMention) {
    rows.push({
      value: "mention",
      label: gt`Mention context`,
      description: gt`Find files, threads, and connected environments`,
      icon: AtSignIcon,
      run: onMention,
    });
  }
  rows.push({
    value: "files",
    label: gt`Attach files`,
    description: gt`Choose files from this computer`,
    icon: PaperclipIcon,
    run: onFiles,
    native: true,
  });
  if (onFolder) {
    rows.push({
      value: "folder",
      label: gt`Attach folder`,
      description: gt`Reference a folder in this workspace`,
      icon: FolderIcon,
      run: onFolder,
      native: true,
    });
  }
  return (
    <Combobox<ContextAction>
      items={rows}
      value={null}
      autoHighlight
      onValueChange={(selected) => {
        if (!selected) return;
        if (selected.native) selected.run();
        else pendingAction.current = selected.run;
      }}
      onOpenChangeComplete={(open) => {
        if (open || !pendingAction.current) return;
        const run = pendingAction.current;
        pendingAction.current = null;
        run();
      }}
    >
      <ComboboxTrigger data-arco-ui="context-trigger" aria-label={gt`Add context`} type="button">
        <PlusIcon className="size-3.5" aria-hidden />
      </ComboboxTrigger>
      <ComboboxPopup
        anchor={anchor}
        side={draft ? "bottom" : "top"}
        sideOffset={6}
        data-arco-ui="context-popup"
        initialFocus={search}
        {...composerFloatingLayerProps}
      >
        <ComboboxInput
          ref={search}
          aria-label={gt`Search composer actions`}
          placeholder={gt`Search composer actions…`}
          showTrigger={false}
          unstyled
          data-arco-ui="context-search"
        />
        <ComboboxEmpty>{gt`No matching actions`}</ComboboxEmpty>
        <ComboboxList>
          {(entry: ContextAction) => (
            <ComboboxItem key={entry.value} value={entry} data-arco-ui="context-item">
              <entry.icon aria-hidden className="size-3.5" />
              <span>{entry.label}</span>
              <span className="min-w-0 truncate text-muted-foreground">{entry.description}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
