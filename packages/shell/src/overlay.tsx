import {
  useMode,
  useSetMode,
  useProvideCommandContext,
  useCommand,
  useCommandStore,
  CommandSurfaceProvider,
} from "@tooee/commands";
import type { Mode } from "@tooee/commands";
import {
  OverlayControllerContext,
  OverlayStateContext,
  createOverlayStore,
  selectStack,
  selectTop,
} from "@tooee/overlays";
import type {
  OverlayId,
  OverlayCloseReason,
  OverlayOpenOptions,
  OverlayRenderer,
  OverlayHandle,
  OverlayController,
  OverlayRecord,
  OverlayStore,
  OverlayState,
  OverlayUpdate,
} from "@tooee/overlays";
import { useSelector } from "@xstate/store-react";
import { useCallback, useMemo, useRef, Fragment } from "react";
import type { ReactNode } from "react";

declare module "@tooee/commands" {
  interface CommandContext {
    overlay?: OverlayController;
  }
}

/**
 * The store keeps payloads as `unknown` (one heterogeneous stack), so a typed
 * `OverlayUpdate<TPayload>` is erased here — the same generic-erasure boundary
 * the record already crosses on `open`. The value/updater distinction itself is
 * carried through faithfully; only the payload type is erased.
 */
const eraseUpdate = function eraseUpdate<TPayload>(next: OverlayUpdate<TPayload>): OverlayUpdate {
  if (next.kind === "value") {
    return { kind: "value", value: next.value };
  }

  return {
    kind: "updater",
    // oxlint-disable-next-line anti-slop/no-unknown-parameters, anti-slop/no-unknown-returns -- heterogeneous overlay store erases each public generic payload at this adapter boundary
    update: (previous: unknown): unknown =>
      // SAFETY: The store applies this updater only to the record created from the same typed open call.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- payload type is erased in the store's stack
      next.update(previous as TPayload),
  };
};

interface OverlayBridge {
  setMode: (mode: Mode) => void;
  resetSequence: () => void;
}

/**
 * Escape for an overlay that owns its commands. While a modal surface is on
 * top, root dispatch is suspended, so the root `overlay.close-top` command
 * cannot see Escape. This command sits on the overlay's own surface. It
 * mounts after the overlay content, so an Escape command that the content
 * registers itself runs first.
 */
const OwnedOverlayEscape = function OwnedOverlayEscape({
  onEscape,
}: {
  onEscape: () => void;
}): ReactNode {
  useCommand({
    handler: onEscape,
    hidden: true,
    hotkey: "Escape",
    id: "overlay.close-self",
    modes: ["insert", "cursor", "select"],
    title: "Close overlay",
  });

  return null;
};

export const OverlayProvider = function OverlayProvider({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  const mode = useMode();
  const setMode = useSetMode();
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const commandStore = useCommandStore();

  // The bridge performs the lifecycle side effects the pure store emits:
  // onClose callbacks, legacy host-mode restoration, and the same-id
  // replacement sequence reset (F-09: replacement without a surface remount
  // is invisible to mount-driven surface registration, so the pending chord
  // must be cleared here). Subscribed at store creation — before any child
  // effect can open an overlay.
  const bridgeRef = useRef<OverlayBridge>({
    resetSequence: () => {
      // Placeholder until the effect below binds the live command store.
    },
    setMode: () => {
      // Placeholder until the effect below binds the live mode setter.
    },
  });

  const storeRef = useRef<OverlayStore | null>(null);

  if (storeRef.current === null) {
    storeRef.current = createOverlayStore();
    storeRef.current.on("closed", ({ record, reason, restoreModeTo }) => {
      record.options.onClose?.(reason);

      if (restoreModeTo !== null) {
        bridgeRef.current.setMode(restoreModeTo);
      }

      if (reason === "replaced") {
        bridgeRef.current.resetSequence();
      }
    });
  }

  const overlayStore = storeRef.current;
  bridgeRef.current.setMode = setMode;
  bridgeRef.current.resetSequence = () => {
    commandStore.reset();
  };

  const stack = useSelector(overlayStore, (s) => selectStack(s.context));

  const removeEntry = useCallback(
    (id: OverlayId, reason: OverlayCloseReason) => {
      overlayStore.trigger.closed({ id, reason });
    },
    [overlayStore]
  );

  const open = useCallback(
    <TPayload,>(
      id: OverlayId,
      render: OverlayRenderer<TPayload>,
      payload: TPayload,
      options: OverlayOpenOptions = {}
    ): OverlayHandle<TPayload> => {
      const prevMode = modeRef.current;
      // Owned command surfaces carry their own local mode and never touch the
      // host's global mode.
      let overlayMode = options.mode;

      if (overlayMode === undefined) {
        overlayMode = "insert";
      }

      if (options.ownCommands === true) {
        overlayMode = null;
      }

      const record: OverlayRecord<TPayload> = { id, options, payload, prevMode, render };
      // SAFETY: The record crosses the package store's documented heterogeneous-stack boundary;
      // its renderer, payload, and updater remain together in the same record.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- store records are intentionally erased at this boundary
      overlayStore.trigger.opened({ record: record as OverlayRecord });

      if (overlayMode !== null) {
        setMode(overlayMode);
      }

      const handle: OverlayHandle<TPayload> = {
        close: (reason: OverlayCloseReason = "close") => {
          removeEntry(id, reason);
        },
        id,
        update: (next: OverlayUpdate<TPayload>) => {
          overlayStore.trigger.updated({ id, next: eraseUpdate(next) });
        },
      };

      return handle;
    },
    [overlayStore, setMode, removeEntry]
  );

  const update = useCallback(
    <TPayload,>(id: OverlayId, next: OverlayUpdate<TPayload>) => {
      overlayStore.trigger.updated({ id, next: eraseUpdate(next) });
    },
    [overlayStore]
  );

  const closeTop = useCallback(
    (reason: OverlayCloseReason = "close") => {
      overlayStore.trigger.closedTop({ reason });
    },
    [overlayStore]
  );

  const topId = stack.at(-1)?.id ?? null;

  const controller = useMemo<OverlayController>(
    () => ({
      closeTop,
      open,
      topId,
      update,
    }),
    [open, update, closeTop, topId]
  );

  useProvideCommandContext(() => ({ overlay: controller }));

  useCommand({
    handler: () => {
      closeTop("escape");
    },
    hidden: true,
    hotkey: "Escape",
    id: "overlay.close-top",
    modes: ["insert", "cursor", "select"],
    title: "Close overlay",
    when: () => {
      const top = selectTop(overlayStore.getSnapshot().context);

      return top !== null && top.options.dismissOnEscape !== false;
    },
  });

  const current =
    stack.length > 0 ? (
      <>
        {stack.map((entry, index): ReactNode => {
          const isTop = index === stack.length - 1;

          let node = entry.render({
            close: (reason: OverlayCloseReason = "close") => {
              removeEntry(entry.id, reason);
            },
            id: entry.id,
            isTop,
            payload: entry.payload,
            update: (next: OverlayUpdate) => {
              update(entry.id, next);
            },
          });

          // An overlay that owns its commands is mounted as a command surface:
          // its children bind to a local registry/mode, and modal surfaces
          // suspend parent command dispatch while topmost. Passive surfaces stay
          // mounted for visuals/help without becoming the keyboard owner.
          if (entry.options.ownCommands === true && node !== null && node !== undefined) {
            node = (
              <CommandSurfaceProvider
                id={entry.id}
                role={entry.options.role ?? "modal"}
                initialMode={entry.options.surfaceMode ?? "cursor"}
              >
                {node}
                {entry.options.dismissOnEscape !== false && (
                  <OwnedOverlayEscape
                    onEscape={() => {
                      removeEntry(entry.id, "escape");
                    }}
                  />
                )}
              </CommandSurfaceProvider>
            );
          }

          // Wrap each entry in a keyed Fragment rather than a layout box. A box
          // would become the containing block for the overlay's own absolute/
          // percentage positioning (e.g. left="20%", maxHeight="60%",
          // bottom={1}); since the overlay node is out of normal flow, that box
          // collapses to zero size and the overlay collapses with it. A Fragment
          // adds no layout node, so each overlay positions against the host's
          // overlay container (AppLayout) exactly as it did before the stack
          // change. Stacked absolutely-positioned overlays overlap, preserving
          // covered overlays and passive-over-modal rendering.
          return <Fragment key={entry.id}>{node}</Fragment>;
        })}
      </>
    ) : null;

  const state: OverlayState = {
    // One screen-covering overlay moves the whole stack over the layout, so
    // overlays opened above it still draw above it.
    cover: stack.some((e) => e.options.cover === "layout") ? "layout" : "content",
    current,
    // Passive owned surfaces (e.g. the which-key hint) render for visuals only
    // and never own input, so they don't count as modal. Everything else —
    // legacy overlays and modal owned surfaces — does.
    hasModalOverlay: stack.some(
      (e) => !(e.options.ownCommands === true && e.options.role === "passive")
    ),
    hasOverlay: stack.length > 0,
    stack: stack.map((e) => e.id),
  };

  return (
    <OverlayControllerContext value={controller}>
      <OverlayStateContext value={state}>{children}</OverlayStateContext>
    </OverlayControllerContext>
  );
};
