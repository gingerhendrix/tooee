import type { ScrollBoxRenderable } from "@opentui/core";
import { useOverlayState } from "@tooee/overlays";
import { SearchBar } from "@tooee/search";
import type { SearchState } from "@tooee/search";
import { useTheme } from "@tooee/themes";
import { ToastContainer } from "@tooee/toasts";
import type { ReactNode, RefObject } from "react";

import { StatusBar } from "./status-bar.js";
import type { StatusBarItem } from "./status-bar.js";
import { TitleBar } from "./title-bar.js";

export interface AppLayoutScroll {
  ref: RefObject<ScrollBoxRenderable | null>;
  stickyScroll?: boolean;
  stickyStart?: "bottom" | "top";
  focused?: boolean;
}

export interface AppLayoutProps {
  titleBar?: { title: string; subtitle?: string };
  statusBar: {
    items: readonly StatusBarItem[];
    /** Glyph that shows when items hide. `false` turns it off. Default `"⋯"`. */
    hiddenMarker?: string | false;
  };
  /** Configure the optional scrollbox used for the main content. */
  scroll?: AppLayoutScroll;
  searchBar?: SearchState;
  /**
   * Optional side region, rendered to the right of the main content. The
   * title bar and status bar stay full width, and overlays still cover the
   * content and the side region.
   */
  aside?: ReactNode;
  children: ReactNode;
}

const hasRenderableOverlay = function hasRenderableOverlay(overlay: ReactNode): boolean {
  return (
    overlay !== null &&
    overlay !== undefined &&
    overlay !== false &&
    overlay !== "" &&
    overlay !== 0 &&
    overlay !== 0n
  );
};

export const AppLayout = function AppLayout({
  titleBar,
  statusBar,
  scroll,
  searchBar,
  aside,
  children,
}: AppLayoutProps): ReactNode {
  const { theme } = useTheme();
  const { current: contextOverlay, cover } = useOverlayState();

  // An overlay opened with `cover: "content"` (the default) covers the content
  // row. With `cover: "layout"` it covers the whole column and the toasts, so a
  // full-screen overlay with its own bars hides the host's bars.
  const overlayLayer = hasRenderableOverlay(contextOverlay) ? (
    <box position="absolute" left={0} top={0} width="100%" height="100%">
      {contextOverlay}
    </box>
  ) : null;

  const handleSearchQueryChange = (query: string): void => {
    searchBar?.setSearchQuery(query);
  };

  const handleSearchSubmit = (): void => {
    searchBar?.submitSearch();
  };

  return (
    <box
      flexDirection="column"
      width="100%"
      height="100%"
      position="relative"
      backgroundColor={theme.background}
    >
      {titleBar && <TitleBar title={titleBar.title} subtitle={titleBar.subtitle} />}
      <box style={{ flexDirection: "row", flexGrow: 1, position: "relative" }}>
        {scroll ? (
          <scrollbox
            ref={scroll.ref}
            style={{ flexGrow: 1 }}
            stickyScroll={scroll.stickyScroll}
            stickyStart={scroll.stickyStart}
            focused={scroll.focused ?? true}
          >
            {children}
          </scrollbox>
        ) : (
          <box style={{ flexGrow: 1, overflow: "hidden" }}>{children}</box>
        )}
        {aside}
        {cover === "content" && overlayLayer}
        <ToastContainer />
      </box>
      {searchBar?.searchActive === true ? (
        <SearchBar
          query={searchBar.searchQuery}
          onQueryChange={handleSearchQueryChange}
          onSubmit={handleSearchSubmit}
          matchCount={searchBar.matchingLines.length}
          currentMatch={searchBar.currentMatchIndex}
        />
      ) : (
        <StatusBar items={statusBar.items} hiddenMarker={statusBar.hiddenMarker} />
      )}
      {cover === "layout" && overlayLayer}
    </box>
  );
};
