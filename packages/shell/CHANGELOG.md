## @tooee/shell@0.19.0

### Let a full-screen overlay cover the whole layout

`OverlayOpenOptions` has a new `cover` option. The default, `"content"`, keeps the current placement: `AppLayout` draws the overlay in its content row, between the title bar and the status or search bar. With `cover: "layout"`, `AppLayout` draws the overlay stack over its whole height and above its toasts, so the host's title bar, status bar and toasts do not show around it.

Use it for an overlay that renders its own `View` or `AppLayout`. Before, such an overlay showed two title bars, two status bars, and a toast with two top borders. `useOverlayState().cover` reports `"layout"` while such an overlay is open.

## @tooee/shell@0.18.0

### Require OpenTUI 0.9.7

Tooee now uses OpenTUI 0.9.7. If your app supplies the OpenTUI peers, update both `@opentui/core` and `@opentui/react` to the same 0.9 release, at least 0.9.7.

### Discover shortcuts with which-key

Press `?` at idle to see the current shortcuts and sequence prefixes. Which-key now shows continuations for plain sequences like `g g` even when the app has a leader key. Press a listed key to use it or `Escape` to close the root hints.

## @tooee/shell@0.16.4

### Require OpenTUI 0.8.3

All Tooee packages now require `@opentui/core` and `@opentui/react` `^0.8.3`. Update both dependencies together when upgrading Tooee. Row documents use the native ScrollBox geometry, and command and theme pickers keep their rows visible with OpenTUI's zero-size layout rule. Long Ask prompts keep an editor row visible.

`RowDocumentRenderable` inherits OpenTUI's ScrollBox facade parts: `content`, `viewport`, `wrapper`, and scrollbars are no longer renderables. Read their geometry properties (for example `content.height`) instead of `getLayout()`.

## @tooee/shell@0.16.0

### Move to OpenTUI 0.6.6

Tooee now requires OpenTUI core and React `^0.6.6` and Bun 1.3.14 or newer. Gutters, initial scroll follow and Ask scrollbars are ready on the first frame. Ask cursor placement, line opening and line copy use native editor offsets for wide characters, emoji, tabs and control notation. CLI result promises wait for terminal restoration before returning.

`@tooee/themes` no longer exposes `Theme.syntax`. Use `useTheme().syntax` inside a theme provider, or call `buildSyntaxStyle(theme.colors, renderer.nativeScene)` for imperative rendering. Syntax styles belong to one renderer and must not be shared across renderers.

`hunkdiff` stays pinned at 0.22.0. Its two OpenTUI peer warnings on fresh installs are safe to ignore while its declared peer ranges catch up.

## @tooee/shell@0.14.0

### `Document` gutter uses the theme colours

The `Document` component in `@tooee/shell` did not give its row document a palette. Its gutter used fixed dark colours (`#0d1117` and `#6e7681`) in every theme. `Document` now uses `useGutterPalette()`, so the gutter takes `backgroundElement` and `textMuted` from the active theme, as `MarkdownView` and `CodeView` do. Pass `palette` to choose other colours.

## @tooee/shell@0.13.0

### Copy tells you when no clipboard tool is installed

`copyToClipboard` now resolves `true` when a clipboard tool took the text, and `false` when no tool is installed or the tool exits with an error. Before, it resolved nothing, and the copy commands always showed "Copied".

The copy commands in `@tooee/shell` and the Ask editor now show an error toast when the copy fails. On Linux, install `wl-copy`, `xclip` or `xsel`.

### Remove the unused `Search:` status item from `DocumentScreen`

`DocumentScreen` built a `Search:` status item only while the search bar was open. The search bar replaces the status bar then, so the item never showed. The dead item is gone. The search bar still shows the query and the match count while it is open.

### Export `useNavigationBindings`

`@tooee/shell` now exports `useNavigationBindings(store, options)`. It registers the cursor, select and multi-select keys for a nav-search store that you own. Use it with `useNavSearchStore` and `useSearchBindings` from `@tooee/search` when one screen shares a store between navigation and search. Before, such a screen had to register its own movement keys.

### Escape closes an `ownCommands` modal

An overlay opened with `ownCommands: true` and the default `dismissOnEscape` now closes on Escape, with the close reason `"escape"`. Before, the modal surface suspended root dispatch, so the root Escape command never ran, and `dismissOnEscape` had no effect. An Escape command that the overlay registers itself still runs first.

### The command palette hides unavailable commands and shows remapped keys

The palette now leaves out a command whose `when` returns false when the palette opens. Before, it listed the command, and choosing it did nothing.

The palette now shows the key from the `keys` config, not the command's default key. A root command that a panel command shadows under its remapped key loses its key hint, as dispatch does.

`useEffectiveCommands()` returns two new functions: `hotkeyFor(id)` gives the key that runs a command now, and `isAvailable(id)` checks the command's `when` against the context of the surface that owns it.

### Add search highlight theme tokens

Themes have four new keys: `searchMatchBg`, `searchCurrentMatchBg`, `searchMatchFg`, and `searchCurrentMatchFg`. Every bundled theme sets them.

Search matches in row documents now use a background tinted from `warning`, and the current match uses a background tinted from `primary`. Before, both used the full `warning` and `primary` colours, which made the matched text hard to read. The gutter signs keep their old colours.

A custom theme that leaves out the new keys gets derived values: 22% of `warning` over `background` for `searchMatchBg`, 35% of `primary` over `background` for `searchCurrentMatchBg`, and `warning` and `primary` for the signs. Over a transparent `background`, the derived backgrounds are translucent.

### Keep the status bar and title bar on one row

The status bar and the title bar no longer wrap onto a second row when the terminal is narrow. Before, a label could also lose its gap to its value.

`StatusBarItem` has new optional fields. `priority` sets which items stay longest. `align: "end"` puts an item at the right edge. `compact` gives a shorter form. `truncate` and `minValueWidth` let a value shorten with an ellipsis. When items do not fit, the bar uses compact forms first. Then it shortens or hides items, lowest priority first. A `⋯` glyph shows when items hide. Pass `hiddenMarker` to `StatusBar` or `AppLayout.statusBar` to change the glyph, or `false` to turn it off.

`StatusPriority` names the shared scale: `critical`, `position`, `focus`, `content`, `background` (the default), and `hint`. `fitStatusBar`, `fitTitleBar`, and `truncateCells` are exported for apps and tests.

`DocumentScreen` now shows `Mode:` and `Cursor:` at the right edge. `Cursor:` shortens to `Ln` when the bar is narrow. Built-in items in `@tooee/view`, `@tooee/ask`, and `@tooee/choose` have priorities, and their key hints go first.

The title bar shortens its subtitle first, hides it below 8 cells, and then shortens the title.

Items with only `label` and `value` look the same as before when they fit.

## @tooee/shell@0.12.0

### Markdown heading outline beside the document

The Markdown view can show an outline of its headings in a panel on the right. `g o` opens the outline and gives it focus. In the outline, `j` and `k` move, `g g` and `G` go to the first and last heading, `enter` moves the document cursor to the heading and returns to the document, `escape` returns to the document, and `g o` closes the outline. The heading that contains the cursor is marked, so the outline follows the document. A jump to a heading inside closed folds opens them. Below 60 columns the outline is hidden. `tab` keeps its multi-select meaning.

A jump from the outline puts the heading three lines below the top of the document view. While the outline has focus, the fold keys `z a`, `z c` and `z o` act on the section of the selected heading. The new `z z` key opens the fold at the cursor or selected heading when it is closed, and closes it when it is open.

`tooee view --outline` and the `outline` option on `View` and `launch()` open the outline at start. `AppLayout` and `DocumentScreen` accept an `aside` region beside the content. `MarkdownView` accepts a `width`, and `@tooee/renderers` exports `getPlainText` and `RowScrollAlign`. The document controller in `@tooee/shell` gains `revealRow(index, { align, margin })`, which scrolls a row to a given place in the view.

## @tooee/shell@0.10.2

### Update OpenTUI to 0.5.12 and refresh dependencies

Tooee now builds and tests against OpenTUI 0.5.12. The `@opentui/core` and `@opentui/react` peer ranges move from `^0.5.1` to `^0.5.12`, so apps that embed Tooee packages should install OpenTUI 0.5.12 or later.

`@tooee/diff` now uses `hunkdiff` 0.22.0. Its OpenTUI peers accept the new runtime, so installs no longer warn about `hunkdiff` peers. `@tooee/diff` also installs `@pierre/diffs` 1.3.5, which the Hunk OpenTUI components need at runtime.

Markdown parsing moves to `marked` 18. Heading rows in the Markdown view now search and copy as the heading line alone, without trailing blank lines. Chooser rows keep a blank column before the scrollbar under the new OpenTUI text wrapping.

React 19.3 and `@xstate/store` 4.2.3 are the new tested versions.

## @tooee/shell@0.10.1

### `g g` and `G` bring back their row after a wheel scroll

Before, `g g` and `G` did nothing when the cursor was already on the first or last row and the view was scrolled away from it. Now a document scrolls that row back into view. With `followTail`, `G` also pins the view to the bottom again.

The nav-search store now emits `jumped` for every `jump` that lands on a row, also when the cursor does not move.

## @tooee/shell@0.10.0

### Sticky-bottom follow for documents

`useDocumentController` takes a new `followTail` option for streamed rows. A followed document opens on its last row. While the viewport is at the bottom, it stays pinned there as rows arrive, and a cursor on the last row moves to the new last row. Scroll up to stop following. Scroll back to the bottom to follow again. `Document` turns on the scroll box's sticky-bottom scroll for you.

`RowDocumentRenderable` has a new `isScrolledToBottom()` method.

### Keep the scroll position when document rows update

Documents built on `useDocumentController` no longer jump back to the cursor row when their rows change. Streamed rows and in-place text updates now keep a wheel-scrolled viewport where it is. The view still follows the cursor when the cursor moves.

## @tooee/shell@0.9.0

### Keep terminal UI output out of shell results

Ask, Choose, and View now use the controlling terminal for interactive input and screen output when process streams carry piped or redirected data. Command substitution and pipelines receive clean result text. Piped View sessions remain interactive after stdin closes.

### Remove the 0.8 compatibility APIs

Tooee 0.9 removes the compatibility forms deprecated in 0.8. `Choose` now accepts only direct chooser props and `actions`; `launchCli` provider settings must be nested under `provider`; and `AppLayout` scrolling must use `scroll`.

The config color type is now only `ColorMode`, command surfaces use `useSurfaceInvoke`, and overlays use handles plus state hooks instead of `show`, `hide`, and `isOpen`. The `tooee table` command has also been removed; use `tooee view --renderer table`.

See [the 0.9 migration guide](../docs/migration-0.8-to-0.9.md) for replacements.

## @tooee/shell@0.8.0

### Clarify package ownership and compatibility APIs

The low-level command store APIs now come from `@tooee/commands/store`. This entry owns `CommandStoreInstance`, `ContextGetter`, `CreateCommandStoreOptions`, `KeyDispatchResult`, `selectSurfaceCommandMap`, `selectGroups`, `ModeProvider`, `ModeProviderProps`, `SequenceTracker`, its related sequence types, `createBaseStore`, and `createCommandStore`. These names are no longer exported from the main `@tooee/commands` entry.

`CloseButton` moved from `@tooee/themes` to `@tooee/layout`. The `rankBy` compatibility re-export was removed from `@tooee/renderers`; import it from `@tooee/fuzzy`.

The overlay store event payload types `OverlayClosedEmit`, `OverlayClosedEvent`, `OverlayClosedTopEvent`, `OverlayOpenedEvent`, `OverlayStoreEvents`, and `OverlayUpdatedEvent` are no longer exported from `@tooee/overlays`. `AnyRoute`, `ScreenFocusProvider`, and `getRouteChain` are no longer exported from `@tooee/router`.

`useCommandContext` is deprecated in favor of `useSurfaceInvoke`. The overlay controller methods `show`, `hide`, and `isOpen` are deprecated in favor of the handle returned by `open` and overlay state hooks.

### Schedule removal of top-level launch provider options

The top-level `leader`, `config`, `initialMode`, and `sequenceTimeoutMs` options on `launchCli` are deprecated. Move these values into `provider` before the aliases are removed in 0.9.0.

### Add named hook and table formatting contracts

Export named result and option types for router, shell, and view hooks. Export `formatTableCell` as the shared table value formatter. Date cells now use the same ISO text for display, whole-document copy, row copy, and search.

### Share fuzzy ranking and move the theme picker to shell

`@tooee/fuzzy` now exports `rankBy`, which returns score-sorted matches with source indices and matched character positions.

Theme picker integration now belongs to `@tooee/shell`. Import `useThemePicker` and its public types from shell. `@tooee/themes` now contains theme loading and context APIs without command or fuzzy dependencies.

### Align public application contracts

The Ask, Choose, View, shell, and command-context APIs now use consistent public contracts. See [the 0.8 migration guide](../docs/migration-0.7-to-0.8.md).

### Migration

- Ask launch now returns `string | null`. The CLI host now owns stdout writes and process exit. Choose launch keeps its `ChooseResult | null` result, and View launch resolves with `void` when its session ends.
- `Choose` accepts `title`, `prompt`, `placeholder`, `multi`, and `emptyMessage` as top-level props. Its `options` prop remains as a deprecated alias for one release. Use `actions` instead of the deprecated `commands` alias.
- `CommandContext` augmentations such as `ask`, `choose`, `view`, `overlay`, and `toast` are optional. Check that a field is present before use.
- Deprecated top-level `launchCli` provider aliases and the `tooee table` command remain available until 0.9.0.

## @tooee/shell@0.7.3

### Add explicit clipboard shortcuts

View documents and Ask editors now use `yy` to copy the current semantic row or line, `yg` to copy the whole document, and `yv` to copy the active selection.

## @tooee/shell@0.7.2

### Add the Tooee documentation site

Tooee now includes a small searchable documentation site for `tooee.dev`, starting with an overview and CLI setup guide.

### Restore expected CLI view and exit behavior

Standalone ask and choose sessions now exit on Ctrl+C. View keeps `q` available in error and empty-directory states, honors persisted diff layouts, and includes CSV, TSV, diff, and patch files in directory browsing.

## @tooee/shell@0.7.1

### Ship the compiled `@tooee/diff` output

`@tooee/diff@0.7.0` reached npm without its `dist` build, so importing the package, or opening a diff through `@tooee/view`, failed to resolve. This release republishes the package with the compiled entry point in place. Install `0.7.1` or later for diff rendering.

## @tooee/shell@0.7.0

### Render diffs with Hunk

Patches are now a first-class Tooee format. `tooee view changes.patch` (or piping `git diff` into `tooee view`) opens a diff viewer built on Hunk's OpenTUI primitives, with stacked and split layouts, word-level highlights and multi-file review.

Navigation is per hunk: `j`/`k` step between hunks, `]`/`[` jump between files, `f` opens a file picker, `s` toggles split, `w` toggles wrapping, and `h`/`l` pan wide hunks. Search, copy and selection all work in real patch text.

Markdown ` ```diff ` and ` ```patch ` fences render as diff blocks too, with `split`, `nolines` and `wrap` options in the fence info string. Fences that are not real unified diffs keep falling back to the syntax-highlighted code block.

## @tooee/shell@0.5.0

### Display native images in View

View can open PNG, JPEG, GIF, and WebP files through OpenTUI's native image renderer. Markdown now displays standard image links and Obsidian `![[image]]` embeds, including optional dimensions.

## @tooee/shell@0.4.1

### Adopted tegami for version managment
