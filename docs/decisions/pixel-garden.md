# A shared pixel garden for Fing Mei

## Decision

Draw the environment, dragon, toys and effects on a single low-resolution canvas. Round only while drawing. Give the canvas nearest-neighbor scaling, and keep controls, labels, meters and dialogs in the DOM. An invisible button tracks each playable subject so a keyboard can reach the same actions.

## Why

Fing Mei can walk, change size, turn, catch a ball, watch the pointer and pick up dirt. The old independently scaled SVGs gave the scene and the pet different coordinates. The new scene uses the same units for input, rendering and physics. The view converts CSS pixels to garden coordinates, then translates and reflects into the dragon's local frame. Both the spots the player sees and the sponge tests use the same local anchors.

The layout reserves room for controls and speech before choosing the pixel scale. A cached landscape changes with time of day, weather and viewport. Animation layers can change every frame without regenerating the mountains or flowers.

## Two clocks

The saved pet still advances by elapsed minutes, including when the page is closed. Dirt comes from the same hygiene state. A frame clock drives motion, expressions, collisions and gestures while the garden is visible. Opening a dialog pauses that clock. Missing frames never replay hours of toy use. A bath commits only after contact and all visible marks have been covered.

Real and debug pets share the simulation. Charm discovery replaces the collection instead of mutating the array shared by a new preview. The real dragon stays under `fing.v1`. Postcards have separate storage so an album does not get rewritten with every care update. Debug postcards can only be downloaded.

## Trying a form

The four-day wait for the adult matters to the life cycle. The growth gallery and `#preview/Adult` links give players a separate, playable copy at 13:00, even during local sleeping hours. The app removes the fragment on entry so reloading always resumes the real pet. A preview in another tab reads the latest real save before returning, preserving care given while the preview was open.

## Trade-offs

Input targets and animation anchors need to stay aligned when a body shape changes. Check each form at phone and desktop sizes and scrub every patch. Camera output uses only the scene canvas, so menus and speech stay out of the picture. The browser does not expose the scene's individual pixels as accessible content. The associated controls and status messages carry that information.
