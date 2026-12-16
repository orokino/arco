import {
  ArchiveIcon,
  SearchIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChartNoAxesColumnIcon,
  HouseIcon,
  ListFilterIcon,
  SettingsIcon,
  XIcon,
} from "lucide-react";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import type { RefObject } from "react";
import { T, useGT } from "gt-react";
import { memo, useRef } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { useAtomValue } from "@effect/atom-react";
import { openCommandPalette } from "../../commandPaletteBus";
import { useEnvironmentIdentificationMode } from "../../hooks/useSettings";
import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { shortcutLabelForCommand } from "../../keybindings";
import {
  navigateHistory,
  useCanNavigateHistory,
  type HistoryDirection,
} from "../../navigationHistory";
import { hasMcpFailuresAtom } from "../../state/presentation";
import { primaryServerKeybindingsAtom } from "../../state/server";
import { cn } from "../../lib/utils";
import {
  useIssuesSupported,
  usePrimaryEnvironment,
  usePullRequestsSupported,
} from "../../state/environments";
import {
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRadioItemIndicator,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "../ui/menu";
import {
  resolveEnvironmentIdentificationPillLabel,
  resolveSidebarStageBackdropVariant,
  SidebarStageBackdrop,
  useEnvironmentStageLabel,
} from "../SidebarStageBackdrop";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebarMobile,
} from "../ui/sidebar";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import { IssueGlyph } from "../issue/issuePresentation";
import { isSidebarUtilityPage, useNavigateToMainApp } from "./mainAppLocation";
import { SidebarThreadUndoNotice } from "./SidebarThreadUndoNotice";
import { SidebarHostPressureWarning } from "./SidebarHostPressureWarning";
import { SidebarProviderUpdatePill } from "./SidebarProviderUpdatePill";
import { SidebarUpdateArchitectureWarning, SidebarUpdatePill } from "./SidebarUpdatePill";
import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { observeResize } from "~/lib/observeResize";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import {
  agentSource,
  NO_AGENT_FILTERS,
  type AgentFilters,
  type AgentProviders,
} from "./agentFilters";

export const SidebarChromeHeader = memo(function SidebarChromeHeader({
  isElectron,
  searchButtonRef,
}: {
  isElectron: boolean;
  searchButtonRef: RefObject<HTMLButtonElement | null>;
}) {
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const searchShortcut = shortcutLabelForCommand(keybindings, "commandPalette.toggle");
  const stageLabel = useEnvironmentStageLabel();
  const environmentIdentificationMode = useEnvironmentIdentificationMode();
  const gt = useGT();
  // Keep the clean Arco toolbar on nightly; preserve explicitly selected artwork or pill.
  const backdropVariant = resolveSidebarStageBackdropVariant(
    stageLabel,
    environmentIdentificationMode === "artwork" ? "none" : environmentIdentificationMode,
  );
  const pillLabel =
    environmentIdentificationMode === "pill"
      ? resolveEnvironmentIdentificationPillLabel(stageLabel)
      : null;

  return (
    <div data-arco-ui="sidebar-toolbar" className={isElectron ? "drag-region" : undefined}>
      {backdropVariant ? <SidebarStageBackdrop variant={backdropVariant} /> : null}
      <div className="relative z-10 flex shrink-0 items-center md:hidden">
        <SidebarTrigger
          variant={backdropVariant ? "media-navigation" : "ghost"}
          className="relative top-auto translate-y-0"
          aria-label={gt`Toggle main sidebar`}
        />
      </div>
      <SharedTooltipTrigger
        render={
          <Button
            aria-label={gt`Search chats, files, and actions`}
            data-arco-ui="palette-button"
            ref={searchButtonRef}
            size="icon-sm"
            variant="ghost"
            onClick={() => {
              if (isMobile) setOpenMobile(false);
              openCommandPalette();
            }}
          />
        }
        label={
          searchShortcut
            ? gt`Search chats, files, and actions (${{ shortcut: searchShortcut }})`
            : gt`Search chats, files, and actions`
        }
        side="bottom"
      >
        <SearchIcon aria-hidden className="size-3.5" />
      </SharedTooltipTrigger>
      {pillLabel ? (
        <Badge data-environment-identification="pill" size="sm" variant="secondary">
          {pillLabel}
        </Badge>
      ) : null}
      {isElectron || (typeof window !== "undefined" && window.navigation != null) ? (
        <div data-arco-ui="history" className="hidden md:flex">
          <HistoryNavigationButton direction="back" onBackdrop={backdropVariant !== null} />
          <HistoryNavigationButton direction="forward" onBackdrop={backdropVariant !== null} />
        </div>
      ) : null}
    </div>
  );
});

export function SidebarBrandWidthProbe({
  isElectron,
  onWidthChange,
}: {
  isElectron: boolean;
  onWidthChange: (width: number) => void;
}) {
  const observeWidth = (probe: HTMLDivElement) => {
    return observeResize(probe, ([entry]) => {
      if (entry) onWidthChange(entry.borderBoxSize[0]?.inlineSize ?? probe.offsetWidth);
    });
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none invisible fixed top-0 left-0 flex w-max border-r border-transparent pr-3"
      ref={observeWidth}
    >
      <div className="ml-[var(--workspace-titlebar-content-left)] flex gap-1">
        <span className="w-[var(--workspace-titlebar-control-size)]" />
        {isElectron ? <div className="w-[calc(2*var(--workspace-titlebar-control-size))]" /> : null}
      </div>
    </div>
  );
}

function HistoryNavigationButton({
  direction,
  onBackdrop,
}: {
  direction: HistoryDirection;
  onBackdrop: boolean;
}) {
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const enabled = useCanNavigateHistory(direction);
  const gt = useGT();
  const label = direction === "back" ? gt`Go back` : gt`Go forward`;
  const shortcutLabel = shortcutLabelForCommand(
    keybindings,
    direction === "back" ? "navigation.back" : "navigation.forward",
  );
  const Icon = direction === "back" ? ArrowLeftIcon : ArrowRightIcon;
  return (
    <SharedTooltipTrigger
      render={
        <Button
          aria-label={label}
          className={cn(
            "[-webkit-app-region:no-drag]",
            onBackdrop && "relative top-auto translate-y-0",
          )}
          disabled={!enabled}
          onClick={() => navigateHistory(direction)}
          size="icon-sm"
          variant={onBackdrop ? "media-navigation" : "ghost"}
        />
      }
      label={
        <>
          {label}
          {shortcutLabel ? ` (${shortcutLabel})` : ""}
        </>
      }
      side="bottom"
    >
      <Icon className="size-3.5" />
    </SharedTooltipTrigger>
  );
}

export interface SidebarColumns {
  readonly updated: boolean;
  readonly environment: boolean;
  readonly pr: boolean;
  readonly branch: boolean;
  readonly source: boolean;
}

interface SidebarDisplayOptions {
  filters: AgentFilterControls;
  alphabetical: boolean;
  onAlphabeticalChange: (alphabetical: boolean) => void;
  columns: SidebarColumns;
  onColumnChange: (name: keyof SidebarColumns, checked: boolean) => void;
  grouped: boolean;
  onGroupedChange: (grouped: boolean) => void;
  showEmpty: boolean;
  onShowEmptyChange: (showEmpty: boolean) => void;
  multiline: boolean;
  onMultilineChange: (multiline: boolean) => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  scopedRead: boolean;
  onMarkAllRead: () => void;
}

interface AgentFilterControls {
  readonly value: AgentFilters;
  readonly onChange: (value: AgentFilters) => void;
  readonly optionsRef: RefObject<HTMLButtonElement | null>;
  readonly environments: ReadonlyMap<string, string>;
  readonly providers: AgentProviders;
  readonly threads: readonly EnvironmentThreadShell[];
}

function useAgentFilterLabels() {
  const gt = useGT();
  return {
    status: {
      working: gt({ context: "thread status" })`Working`,
      attention: gt`Needs you`,
      unread: gt`Unread`,
      waiting: gt({ context: "thread status" })`Waiting`,
      ready: gt({ context: "thread status" })`Ready`,
      failed: gt`Failed or limited`,
      offline: gt`Connecting or offline`,
    },
    pr: { with: gt`With PR`, without: gt`Without PR` },
  } satisfies {
    [K in "status" | "pr"]: Record<NonNullable<AgentFilters[K]>, string>;
  };
}

export function SidebarAppliedFilters({ filters }: { filters: AgentFilterControls }) {
  const gt = useGT();
  const labels = useAgentFilterLabels();
  const { status, pr, environment, source } = filters.value;
  const summary = [
    status && labels.status[status],
    pr && labels.pr[pr],
    environment && (filters.environments.get(environment) || environment),
    source,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="mt-1 flex min-w-0 items-center gap-2 ps-2 text-xs text-sidebar-muted-foreground">
      <ListFilterIcon aria-hidden className="size-3.5 shrink-0" />
      <SharedTooltipTrigger render={<span className="min-w-0 flex-1 truncate" />} label={summary}>
        {summary}
      </SharedTooltipTrigger>
      <Button
        variant="ghost-muted"
        size="icon-sm"
        aria-label={gt`Clear filters`}
        onClick={() => {
          filters.onChange(NO_AGENT_FILTERS);
          filters.optionsRef.current?.focus({ preventScroll: true });
        }}
      >
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}

function AgentFilterMenu<K extends keyof AgentFilters>({
  label,
  name,
  choices,
  filters,
}: {
  label: string;
  name: K;
  choices: ReadonlyMap<string, string>;
  filters: AgentFilterControls;
}) {
  const gt = useGT();
  const value = filters.value[name];
  return (
    <MenuSub>
      <MenuSubTrigger disabled={value === null && choices.size === 0}>
        <span className="shrink-0">{label}</span>
        {value !== null ? (
          <span className="ms-auto min-w-0 truncate text-muted-foreground">
            {choices.get(value) ?? value}
          </span>
        ) : null}
      </MenuSubTrigger>
      <MenuSubPopup data-arco-ui="sidebar-popup" className="w-[200px]">
        <MenuRadioGroup
          value={value ?? ""}
          onValueChange={(next) => {
            if (next === "" || choices.has(next)) {
              filters.onChange({ ...filters.value, [name]: next || null });
            }
          }}
        >
          {[["", gt`All`] as const, ...choices].map(([key, title]) => (
            <MenuRadioItem key={key} value={key} closeOnClick>
              <span className="flex items-center gap-2">
                <SharedTooltipTrigger
                  render={<span className="min-w-0 flex-1 truncate" dir="auto" />}
                  label={title}
                >
                  {title}
                </SharedTooltipTrigger>
                <MenuRadioItemIndicator />
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuSubPopup>
    </MenuSub>
  );
}

function SidebarAgentMenus({ filters }: { filters: AgentFilterControls }) {
  const gt = useGT();
  const labels = useAgentFilterLabels();
  // Resolve only the sources of loaded threads, and only while this popup is mounted.
  const sources = [
    ...new Set(filters.threads.map((thread) => agentSource(thread, filters.providers))),
  ];
  const sourceNames = new Map(
    sources.toSorted((a, b) => a.localeCompare(b)).map((source) => [source, source]),
  );
  return (
    <>
      <AgentFilterMenu
        label={gt`Status`}
        name="status"
        choices={new Map(Object.entries(labels.status))}
        filters={filters}
      />
      <AgentFilterMenu
        label={gt`PR`}
        name="pr"
        choices={new Map(Object.entries(labels.pr))}
        filters={filters}
      />
      <AgentFilterMenu
        label={gt`Environment`}
        name="environment"
        choices={filters.environments}
        filters={filters}
      />
      <AgentFilterMenu label={gt`Source`} name="source" choices={sourceNames} filters={filters} />
      {Object.values(filters.value).some((value) => value !== null) ? (
        <MenuItem onClick={() => filters.onChange(NO_AGENT_FILTERS)}>
          <XIcon aria-hidden />
          {gt`Clear filters`}
        </MenuItem>
      ) : null}
    </>
  );
}

function SidebarViewMenu({
  options,
  onArchived,
}: {
  options: SidebarDisplayOptions;
  onArchived: () => void;
}) {
  const gt = useGT();
  const focusSearchAfterClose = useRef(false);
  const labels = {
    updated: gt`Updated`,
    environment: gt`Environment`,
    pr: gt`PR`,
    branch: gt`Branch`,
    source: gt`Source`,
  } satisfies Record<keyof SidebarColumns, string>;
  return (
    <SidebarMenuItem className="shrink-0">
      <Menu
        onOpenChangeComplete={(open) => {
          if (open || !focusSearchAfterClose.current) return;
          focusSearchAfterClose.current = false;
          // Wait for the popup to unmount and release its return-focus handling.
          requestAnimationFrame(() =>
            options.searchInputRef.current?.focus({ preventScroll: true }),
          );
        }}
      >
        <MenuTrigger
          render={
            <SidebarMenuButton
              aria-label={gt`Sidebar options`}
              ref={options.filters.optionsRef}
              size="icon"
              data-arco-ui="options"
            />
          }
        >
          <ListFilterIcon aria-hidden />
        </MenuTrigger>
        <MenuPopup align="end" side="top" data-arco-ui="sidebar-popup" className="w-[220px]">
          <MenuSub>
            <MenuSubTrigger>
              {gt`Grouping`}
              <span className="ms-auto text-muted-foreground">
                {options.grouped ? gt`Repository` : gt`None`}
              </span>
            </MenuSubTrigger>
            <MenuSubPopup data-arco-ui="sidebar-popup">
              <MenuRadioGroup
                value={options.grouped ? "repository" : "none"}
                onValueChange={(value) => options.onGroupedChange(value === "repository")}
              >
                <MenuRadioItem value="repository">{gt`Repository`}</MenuRadioItem>
                <MenuRadioItem value="none">{gt`None`}</MenuRadioItem>
              </MenuRadioGroup>
            </MenuSubPopup>
          </MenuSub>
          <MenuSub>
            <MenuSubTrigger disabled={!options.grouped}>{gt`Ordering`}</MenuSubTrigger>
            <MenuSubPopup data-arco-ui="sidebar-popup" className="w-[200px]">
              <MenuRadioGroup
                value={options.alphabetical ? "name" : "default"}
                onValueChange={(value) => options.onAlphabeticalChange(value === "name")}
              >
                <MenuRadioItem value="default">{gt`Default`}</MenuRadioItem>
                <MenuRadioItem value="name">{gt`Name`}</MenuRadioItem>
              </MenuRadioGroup>
            </MenuSubPopup>
          </MenuSub>
          <MenuSub>
            <MenuSubTrigger disabled={!options.grouped}>{gt`Show`}</MenuSubTrigger>
            <MenuSubPopup data-arco-ui="sidebar-popup" className="w-[200px]">
              {(Object.keys(labels) as Array<keyof SidebarColumns>).map((name) => (
                <MenuCheckboxItem
                  key={name}
                  indicatorPlacement="end"
                  disabled={options.multiline}
                  checked={options.columns[name]}
                  onCheckedChange={(checked) => options.onColumnChange(name, checked)}
                >
                  {labels[name]}
                </MenuCheckboxItem>
              ))}
              <MenuSeparator />
              <MenuCheckboxItem
                checked={options.showEmpty}
                onCheckedChange={options.onShowEmptyChange}
              >
                {gt`Empty repositories`}
              </MenuCheckboxItem>
              <MenuCheckboxItem
                checked={options.multiline}
                onCheckedChange={options.onMultilineChange}
              >
                {gt`Thread details`}
              </MenuCheckboxItem>
            </MenuSubPopup>
          </MenuSub>
          <MenuSeparator />
          <MenuGroup>
            <MenuGroupLabel>{gt`Filters`}</MenuGroupLabel>
            <SidebarAgentMenus filters={options.filters} />
            <MenuCheckboxItem
              checked={options.searchOpen}
              onCheckedChange={(checked) => {
                focusSearchAfterClose.current = checked;
                options.onToggleSearch();
              }}
              indicatorPlacement="end"
              closeOnClick
            >
              {gt`Search in sidebar`}
            </MenuCheckboxItem>
            <MenuItem onClick={onArchived}>
              <ArchiveIcon aria-hidden />
              {gt`Archived`}
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem onClick={options.onMarkAllRead}>
            {options.scopedRead ? gt`Mark matches as read` : gt`Mark All as Read`}
          </MenuItem>
        </MenuPopup>
      </Menu>
    </SidebarMenuItem>
  );
}

const SidebarUtilityMenu = memo(function SidebarUtilityMenu({
  options,
}: {
  options: SidebarDisplayOptions;
}) {
  const workspace = usePrimaryEnvironment()?.label?.trim() || "Arco";
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const gt = useGT();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const isOnUtilityPage = useLocation({
    select: (location) => isSidebarUtilityPage(location.pathname),
  });
  const hasMcpFailures = useAtomValue(hasMcpFailuresAtom);
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();
  const closeMobileSidebar = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  const handlePullRequestsClick = () => {
    closeMobileSidebar();
    void navigate({
      to: "/pull-requests",
      search: readPullRequestListPreferences(),
    });
  };
  const handleIssuesClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/issues", search: readIssueListPreferences() });
  };
  const handleSettingsClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/settings" });
  };

  const handleUsageClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/usage" });
  };

  const handleBackClick = () => {
    closeMobileSidebar();
    void navigateToMainApp();
  };

  return (
    // Keep room for undo and updates at the minimum sidebar width.
    <SidebarMenu data-arco-ui="utility" className="flex-row items-center">
      {isOnUtilityPage ? (
        <SidebarMenuItem className="min-w-0 flex-1">
          <SidebarMenuButton onClick={handleBackClick}>
            <ArrowLeftIcon />
            <span>
              <T>Back</T>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ) : (
        <SidebarMenuItem className="min-w-0 flex-1">
          <Menu>
            <MenuTrigger render={<SidebarMenuButton data-arco-ui="workspace" title={workspace} />}>
              <span data-arco-ui="avatar" aria-hidden>
                {Array.from(workspace)[0]?.toLocaleUpperCase()}
              </span>
              <span className="truncate">{workspace}</span>
              {hasMcpFailures ? (
                <span
                  aria-label={gt`MCP errors`}
                  role="img"
                  className="size-2 shrink-0 rounded-full bg-warning"
                />
              ) : null}
            </MenuTrigger>
            <MenuPopup
              align="start"
              side="top"
              sideOffset={12}
              data-arco-ui="sidebar-popup"
              className="w-[calc(var(--anchor-width)+32px)]"
            >
              <MenuItem onClick={handleSettingsClick}>
                <SettingsIcon aria-hidden />
                {gt`Settings`}
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                onClick={() => {
                  closeMobileSidebar();
                  void navigate({ to: "/" });
                }}
              >
                <HouseIcon aria-hidden />
                {gt`Home`}
              </MenuItem>
              {pullRequestsSupported && !hiddenEntries.includes("pullRequests") ? (
                <MenuItem onClick={handlePullRequestsClick}>
                  <PullRequestGlyph.pullRequest />
                  {gt`Pull requests`}
                </MenuItem>
              ) : null}
              {issuesSupported && !hiddenEntries.includes("issues") ? (
                <MenuItem onClick={handleIssuesClick}>
                  <IssueGlyph.issue />
                  {gt({ context: "sidebar link to the list of issues" })`Issues`}
                </MenuItem>
              ) : null}
              {!hiddenEntries.includes("usage") ? (
                <MenuItem onClick={handleUsageClick}>
                  <ChartNoAxesColumnIcon aria-hidden />
                  {gt`Usage`}
                </MenuItem>
              ) : null}
            </MenuPopup>
          </Menu>
        </SidebarMenuItem>
      )}
      <SidebarThreadUndoNotice />
      <SidebarUpdatePill />
      <SidebarHostPressureWarning />
      <SidebarViewMenu
        options={options}
        onArchived={() => {
          closeMobileSidebar();
          void navigate({ to: "/settings/archived" });
        }}
      />
    </SidebarMenu>
  );
});

export const SidebarChromeFooter = memo(function SidebarChromeFooter({
  isElectron,
  options,
}: {
  isElectron: boolean;
  options: SidebarDisplayOptions;
}) {
  return (
    <SidebarFooter data-arco-ui="sidebar-footer" className="@container">
      {/* Half the footer's gap: the icon buttons below already have space above their icons. */}
      <div className="-mb-1 flex flex-col gap-2 empty:hidden">
        <SidebarProviderUpdatePill />
        <SidebarUpdateArchitectureWarning />
      </div>
      <div className={cn(isElectron && "drag-region")}>
        <SidebarUtilityMenu options={options} />
      </div>
    </SidebarFooter>
  );
});
