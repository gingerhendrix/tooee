import { test, expect, afterEach, describe } from "bun:test";

import { useCommand } from "@tooee/commands";
import { AppLayout } from "@tooee/layout";
import { OverlayStateContext, useOverlay, useOverlayState } from "@tooee/overlays";
import type { OverlayCover, OverlayHandle } from "@tooee/overlays";
import { TooeeProvider } from "@tooee/shell";
import { testRender, press } from "@tooee/test-support";
import type { TestSession } from "@tooee/test-support";
import { useToast } from "@tooee/toasts";
import { useRef } from "react";
import type { ReactNode } from "react";

/**
 * A full-screen overlay with an `AppLayout` of its own, the way a nested
 * `View` draws one. Its inner layout gets `current: null`, so it does not draw
 * the overlay stack a second time.
 */
const NestedScreen = function NestedScreen(): ReactNode {
  const overlays = useOverlayState();

  return (
    <OverlayStateContext value={{ ...overlays, current: null }}>
      <box position="absolute" left={0} top={0} width="100%" height="100%">
        <AppLayout
          titleBar={{ title: "INNER_TITLE" }}
          statusBar={{ items: [{ label: "INNER_STATUS" }] }}
        >
          <text content="inner-body" />
        </AppLayout>
      </box>
    </OverlayStateContext>
  );
};

const createNestedScreen = (): ReactNode => <NestedScreen />;

const createHint = (): ReactNode => (
  <box position="absolute" left={0} top={0}>
    <text content="HINT_OVERLAY" />
  </box>
);

const CoverHarness = function CoverHarness({ cover }: { cover?: OverlayCover }): ReactNode {
  const overlay = useOverlay();
  const { toast } = useToast();
  const { cover: stateCover } = useOverlayState();
  const handles = useRef(new Map<string, OverlayHandle<undefined>>());

  useCommand({
    handler: () => {
      handles.current.set(
        "screen",
        overlay.open("screen", createNestedScreen, undefined, {
          cover,
          dismissOnEscape: false,
          mode: null,
        })
      );
    },
    hotkey: "s",
    id: "test.open-screen",
    modes: ["cursor"],
    title: "Open screen",
  });

  useCommand({
    handler: () => {
      handles.current.set(
        "hint",
        overlay.open("hint", createHint, undefined, { dismissOnEscape: false, mode: null })
      );
    },
    hotkey: "h",
    id: "test.open-hint",
    modes: ["cursor"],
    title: "Open hint",
  });

  useCommand({
    handler: () => {
      handles.current.get("screen")?.close();
    },
    hotkey: "x",
    id: "test.close-screen",
    modes: ["cursor"],
    title: "Close screen",
  });

  useCommand({
    handler: () => {
      toast({ duration: 60_000, message: "TOAST_MESSAGE" });
    },
    hotkey: "t",
    id: "test.toast",
    modes: ["cursor"],
    title: "Toast",
  });

  return (
    <AppLayout
      titleBar={{ title: "HOST_TITLE" }}
      statusBar={{ items: [{ label: "HOST_STATUS" }, { label: `cover:${stateCover}` }] }}
    >
      <text content="host-body" />
    </AppLayout>
  );
};

const setup = async function setup(component: ReactNode) {
  const s = await testRender(<TooeeProvider>{component}</TooeeProvider>, {
    height: 14,
    kittyKeyboard: true,
    width: 70,
  });

  await s.renderOnce();

  return s;
};

const countLines = (frame: string, text: string): number =>
  frame.split("\n").filter((line) => line.includes(text)).length;

/** Rows that hold the top border of a toast box. */
const countToastTops = (frame: string): number =>
  frame.split("\n").filter((line) => /┌─+┐/u.test(line)).length;

let testSetup: TestSession;

afterEach(() => {
  testSetup?.renderer.destroy();
});

describe("overlay cover", () => {
  test("the default cover draws a nested screen between the host bars", async () => {
    testSetup = await setup(<CoverHarness />);
    await press(testSetup, "s");
    const frame = testSetup.captureCharFrame();
    const lines = frame.split("\n");

    expect(lines[0]).toContain("HOST_TITLE");
    expect(frame).toContain("INNER_TITLE");
    expect(frame).toContain("INNER_STATUS");
    expect(frame).toContain("HOST_STATUS");
  });

  test('cover: "layout" draws the screen over the host title and status bars', async () => {
    testSetup = await setup(<CoverHarness cover="layout" />);
    expect(testSetup.captureCharFrame()).toContain("HOST_TITLE");

    await press(testSetup, "s");
    const frame = testSetup.captureCharFrame();
    const lines = frame.split("\n").filter((line) => line.trim() !== "");

    expect(lines[0]).toContain("INNER_TITLE");
    expect(lines.at(-1)).toContain("INNER_STATUS");
    expect(frame).toContain("inner-body");
    expect(frame).not.toContain("HOST_TITLE");
    expect(frame).not.toContain("HOST_STATUS");
    expect(frame).not.toContain("host-body");
  });

  test('cover: "layout" draws one toast, from the screen\'s layout', async () => {
    testSetup = await setup(<CoverHarness cover="layout" />);
    await press(testSetup, "s");
    await press(testSetup, "t");
    const frame = testSetup.captureCharFrame();

    expect(countLines(frame, "TOAST_MESSAGE")).toBe(1);
    expect(countToastTops(frame)).toBe(1);
  });

  test("the default cover draws the toast twice for a nested screen", async () => {
    testSetup = await setup(<CoverHarness />);
    await press(testSetup, "s");
    await press(testSetup, "t");

    expect(countToastTops(testSetup.captureCharFrame())).toBe(2);
  });

  test("an overlay opened above a layout cover draws above it", async () => {
    testSetup = await setup(<CoverHarness cover="layout" />);
    await press(testSetup, "s");
    await press(testSetup, "h");
    const frame = testSetup.captureCharFrame();

    expect(frame).toContain("HINT_OVERLAY");
    expect(frame).toContain("INNER_STATUS");
    expect(frame).not.toContain("HOST_STATUS");
  });

  test("the overlay state reports the cover, and closing the screen restores the host bars", async () => {
    testSetup = await setup(<CoverHarness cover="layout" />);
    await press(testSetup, "h");
    expect(testSetup.captureCharFrame()).toContain("cover:content");

    await press(testSetup, "s");
    await press(testSetup, "x");
    const frame = testSetup.captureCharFrame();

    expect(frame).toContain("cover:content");
    expect(frame).toContain("HOST_TITLE");
    expect(frame).toContain("HOST_STATUS");
    expect(frame).toContain("HINT_OVERLAY");
    expect(frame).not.toContain("INNER_TITLE");
  });
});
