---
name: mobile-perspective-viewer
description: Design and build the mobile-first scrollable feed (one primary image per artwork piece) and a fast, familiar multi-perspective viewer for exploring many angles of a sculpture, pottery, or tile piece. Use when planning or implementing mobile feed cards, swipe carousels, angle scrubbers, or zoomable lightboxes.
---

# Mobile Feed & Multi-Perspective Viewer

## Mobile Feed (`< 768px`)
- Present a vertical, single-column stream modeled after familiar social feeds (Reddit/Facebook) with **one primary image per piece**.
- Show concise piece metadata (title, medium/dimensions/year as available) and a clear indicator of how many additional perspectives exist (e.g., perspective count badge or subtle angle prompt).
- Make tapping or swiping into the piece's perspectives immediate and low-friction.

## Multi-Perspective Viewer
- **Familiar Gestures:** Support horizontal swiping/scrolling across all perspectives of a piece, quick tapping via an angle/thumbnail strip, and double-tap or pinch-to-zoom for inspecting details.
- **Easy Exit & Navigation:** Support closing via button, backdrop tap, swipe-down, or `Escape`, and keep browser history (`pushState` / `popstate`) in sync so the mobile Back button closes the viewer and returns to the feed position.
- **Responsive Desktop View:** Adapt cleanly to wider viewports while sharing the same multi-perspective inspection flow.
