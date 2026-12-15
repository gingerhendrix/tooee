import type { CommandSurfaceRole, Mode } from "@tooee/commands";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

// Types

export type OverlayId = string;

export type OverlayCloseReason = "close" | "escape" | "replaced" | "unmounted";

/**
 * Interaction role of an owned overlay surface. A `panel` surface needs a
 * panel group to become active, and overlays have none, so overlays take only
 * `modal` or `passive`. Use `@tooee/panels` for panel surfaces.
 */
export type OverlayRole = Exclude<CommandSurfaceRole, "panel">;

/**
 * The area of `AppLayout` that an overlay covers. `"content"` is the content
 * row between the title bar and the status or search bar. `"layout"` is the
 * whole layout, from the title bar to the status or search bar, above the
 * layout's toasts.
 */
export type OverlayCover = "content" | "layout";

export interface OverlayOpenOptions {
  /** Mode to set while overlay is active (default: "insert"). null = don't change mode. */
  mode?: Mode | null;
  /** Restore previous mode on close (default: true) */
  restoreMode?: boolean;
  /**
   * Allow Escape to close this overlay (default: true). For an `ownCommands`
   * overlay, an Escape command that the overlay registers itself runs first.
   */
  dismissOnEscape?: boolean;
  /**
   * Mount the overlay as an owned command surface: it gets a local command
   * registry and local mode, and (when `role` is "modal") suspends parent app
   * command dispatch while topmost. When set, the overlay does not mutate the
   * host app's global mode. Overlay commands are registered with `useCommand`
   * inside the overlay's render, exactly like a standalone app.
   */
  ownCommands?: boolean;
  /**
   * Interaction role for an owned command surface (default "modal"). Only
   * meaningful when `ownCommands` is true.
   */
  role?: OverlayRole;
  /** Initial local mode for an owned command surface (default "cursor"). */
  surfaceMode?: Mode;
  /**
   * The area of `AppLayout` that the overlay covers (default "content"). Use
   * "layout" for a full-screen overlay that draws its own title bar, status
   * bar and toasts, so the host's bars and toasts do not show around it.
   */
  cover?: OverlayCover;
  /** Lifecycle callback */
  onClose?: (reason: OverlayCloseReason) => void;
}

/**
 * An overlay payload change. The two cases are explicit because an overlay
 * payload may itself be a function: `{ kind: "value" }` always replaces the
 * payload, `{ kind: "updater" }` always derives it from the previous one. A
 * `typeof next === "function"` check cannot tell those apart, so the caller
 * chooses. Use the `overlayValue` / `overlayUpdater` helpers.
 */
export type OverlayUpdate<TPayload = unknown> =
  | { kind: "value"; value: TPayload }
  | { kind: "updater"; update: (previous: TPayload) => TPayload };

/** Replace an overlay payload outright (safe even when the payload is a function). */
export const overlayValue = function overlayValue<TPayload>(
  value: TPayload
): OverlayUpdate<TPayload> {
  return { kind: "value", value };
};

/** Derive the next overlay payload from the previous one. */
export const overlayUpdater = function overlayUpdater<TPayload>(
  update: (previous: TPayload) => TPayload
): OverlayUpdate<TPayload> {
  return { kind: "updater", update };
};

export interface OverlayRenderArgs<TPayload> {
  id: OverlayId;
  payload: TPayload;
  isTop: boolean;
  close: (reason?: OverlayCloseReason) => void;
  update: (next: OverlayUpdate<TPayload>) => void;
}

export type OverlayRenderer<TPayload> = (args: OverlayRenderArgs<TPayload>) => ReactNode;

export interface OverlayHandle<TPayload> {
  id: OverlayId;
  close: (reason?: OverlayCloseReason) => void;
  update: (next: OverlayUpdate<TPayload>) => void;
}

export interface OverlayController {
  open: <TPayload>(
    id: OverlayId,
    render: OverlayRenderer<TPayload>,
    payload: TPayload,
    options?: OverlayOpenOptions
  ) => OverlayHandle<TPayload>;
  update: <TPayload>(id: OverlayId, next: OverlayUpdate<TPayload>) => void;
  closeTop: (reason?: OverlayCloseReason) => void;
  topId: OverlayId | null;
}

export interface OverlayState {
  current: ReactNode | null;
  hasOverlay: boolean;
  /**
   * True when any overlay other than a passive owned surface is open. Passive
   * surfaces (e.g. the which-key hint) render for visuals only and never own
   * input, so they don't count. Use this for guards that should stand down
   * while a modal overlay is up but keep working under passive hints.
   */
  hasModalOverlay: boolean;
  /**
   * Where `AppLayout` draws `current`. It is "layout" when any open overlay
   * was opened with `cover: "layout"`, so overlays above it draw over it.
   */
  cover: OverlayCover;
  stack: OverlayId[];
}

// Contexts

const noop = (): void => {
  // Outside an OverlayProvider every overlay operation is a no-op.
};

const defaultController: OverlayController = {
  closeTop: noop,
  open: (id) => ({
    close: noop,
    id,
    update: noop,
  }),
  topId: null,
  update: noop,
};

const defaultState: OverlayState = {
  cover: "content",
  current: null,
  hasModalOverlay: false,
  hasOverlay: false,
  stack: [],
};

export const OverlayControllerContext = createContext<OverlayController>(defaultController);

export const OverlayStateContext = createContext<OverlayState>(defaultState);

// Hooks

export const useOverlay = function useOverlay(): OverlayController {
  return useContext(OverlayControllerContext);
};

export const useOverlayState = function useOverlayState(): OverlayState {
  return useContext(OverlayStateContext);
};

export const useHasOverlay = function useHasOverlay(): boolean {
  return useContext(OverlayStateContext).hasOverlay;
};

export const useHasModalOverlay = function useHasModalOverlay(): boolean {
  return useContext(OverlayStateContext).hasModalOverlay;
};

export const useCurrentOverlay = function useCurrentOverlay(): ReactNode | null {
  return useContext(OverlayStateContext).current;
};
