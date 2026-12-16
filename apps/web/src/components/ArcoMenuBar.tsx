import { useNavigate } from "@tanstack/react-router";
import { useGT } from "gt-react";
import { lazy, Suspense } from "react";
import { openCommandPalette } from "../commandPaletteBus";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "./ui/menu";
import { useSidebar } from "./ui/sidebar";

const ArcoMenuBarWorkspace = lazy(() => import("./ArcoMenuBarWorkspace"));
const productName = "Arco";

/** Renderer-only menus: native window controls and the trust/recovery menu still belong to T3. */
export function ArcoMenuBar() {
  const gt = useGT();
  const navigate = useNavigate();
  const { toggleSidebar } = useSidebar();
  return (
    <nav data-arco-ui="menubar" className="drag-region" aria-label={productName}>
      <img width={14} height={14} src="/arco.svg" alt="" />
      <Menu>
        <MenuTrigger>{gt`File`}</MenuTrigger>
        <MenuPopup align="start">
          <MenuItem onClick={() => openCommandPalette({ open: "new-thread-in" })}>
            {gt`New Chat…`}
          </MenuItem>
          <MenuItem onClick={() => openCommandPalette({ open: "add-project" })}>
            {gt`Open Repository…`}
          </MenuItem>
          <Suspense fallback={null}>
            <ArcoMenuBarWorkspace />
          </Suspense>
          <MenuSeparator />
          <MenuItem onClick={() => void navigate({ to: "/settings/general" })}>
            {gt`Settings`}
          </MenuItem>
        </MenuPopup>
      </Menu>
      <Menu>
        <MenuTrigger>{gt`Edit`}</MenuTrigger>
        <MenuPopup align="start">
          <MenuItem onClick={() => openCommandPalette()}>{gt`Find a chat or command…`}</MenuItem>
          <MenuItem onClick={() => void navigate({ to: "/settings/keybindings" })}>
            {gt`Keyboard Shortcuts`}
          </MenuItem>
          <MenuItem onClick={() => void navigate({ to: "/settings/providers" })}>
            {gt`Configure Providers`}
          </MenuItem>
        </MenuPopup>
      </Menu>
      <Menu>
        <MenuTrigger>{gt`View`}</MenuTrigger>
        <MenuPopup align="start">
          <MenuItem onClick={toggleSidebar}>{gt`Toggle Sidebar`}</MenuItem>
          <MenuItem onClick={() => openCommandPalette()}>{gt`Command Palette`}</MenuItem>
          <MenuSeparator />
          <MenuItem onClick={() => void navigate({ to: "/settings/appearance" })}>
            {gt`Appearance`}
          </MenuItem>
        </MenuPopup>
      </Menu>
      <Menu>
        <MenuTrigger>{gt`Help`}</MenuTrigger>
        <MenuPopup align="start" className="w-64">
          <div className="px-2 py-2 text-xs text-muted-foreground">
            <strong className="block text-foreground">{productName}</strong>
            {gt`Unofficial frontend for T3 Code. Not affiliated with T3 Tools, Cursor or xAI.`}
          </div>
          <MenuSeparator />
          <MenuItem onClick={() => void navigate({ to: "/settings/about" })}>
            {gt`About the host app`}
          </MenuItem>
          <MenuItem onClick={() => void navigate({ to: "/settings/open-source-licenses" })}>
            {gt`Open Source Licenses`}
          </MenuItem>
        </MenuPopup>
      </Menu>
    </nav>
  );
}
