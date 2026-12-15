---
packages:
  "@tooee/overlays": minor
  "@tooee/layout": minor
  "@tooee/shell": minor
---

## Let a full-screen overlay cover the whole layout

`OverlayOpenOptions` has a new `cover` option. The default, `"content"`, keeps the current placement: `AppLayout` draws the overlay in its content row, between the title bar and the status or search bar. With `cover: "layout"`, `AppLayout` draws the overlay stack over its whole height and above its toasts, so the host's title bar, status bar and toasts do not show around it.

Use it for an overlay that renders its own `View` or `AppLayout`. Before, such an overlay showed two title bars, two status bars, and a toast with two top borders. `useOverlayState().cover` reports `"layout"` while such an overlay is open.
