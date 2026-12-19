# Portfolio analytics

GA4 stream `G-7VWZR5Z902` runs on juleswellner.com and www.juleswellner.com only.
Local development and previews send nothing. Events queue until the deferred tag loads.
Very short visits can be lost. Use a single canonical hostname for session attribution.

In Admin → Data streams → Web → Enhanced measurement → Page views, turn off
page changes based on browser history events. Keep page loads enabled so viewer
history changes do not inflate page counts.
