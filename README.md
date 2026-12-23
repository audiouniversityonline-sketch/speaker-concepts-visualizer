# Speaker Concepts Visualizer

Eleven interactive demos for the Audio University video on small speaker design, sponsored by Guitar Center, using the IK Multimedia iLoud Micro Monitor 2: Speaker basics, Speaker excursion, Speaker cabinets, The box is an air spring, Hofmann's Iron Law, Port tuning, Sealed vs ported, Port noise, DSP, Frequency response spec and SBIR. Built as the on-camera visual aid for that video.

The speakers in the demos are generic, modeled with textbook physics (Thiele/Small box models, Helmholtz port tuning, image-source wall reflections). They are not measurements of any product.

Single HTML file, no build step. Everything is drawn in the browser on canvas. It loads nothing from other sites.

## Files

- `index.html` is the whole app.
- `src/` holds the five parts that `index.html` is made from. To rebuild after editing them, run `cat src/part1.html src/part2.js src/part3.js src/part4.js src/part5.js > index.html`.
- `fonts/` holds Jost 400, 800 and 800 italic (SIL Open Font License, see `fonts/OFL-Jost.txt`). The CSS lists Futura PT first, so the page shows Futura PT only on a computer where it is installed. Futura PT is never served from this repo.
- `img/crest-on-dark.svg` is the Audio University crest from the brand guidelines.

## Links and the email gate

Same pattern as the Monitoring Visualizer:

| Audience | Link | Where it goes | Gate |
|---|---|---|---|
| Members and people already on the list | `?optedin=1&v=N` | Circle page `/speaker-visualizer` (linked from the Resources post and the Kit email) | Never shown |
| New visitors | `?v=N` | Circle page `/speaker-visualizer-sign-up`, for YouTube descriptions and any public link | First demo free; opening a second asks for first name and email |
| Members | `?tier=member&v=N` | Available if a members-only page is ever needed | Never shown |

The gate posts to the Kit form in `KIT_FORM_ID` (`src/part5.js`) and remembers the visitor in `localStorage` (`sv_subscribed`), so returning visitors are not asked again. Kit answers 200 even when it holds a sign-up for its security check, so `submitToKit` reads the status: a held visitor sees Kit's check in the box, and the tool opens once they pass it. If Kit can't be reached, or its check page never loads, the visitor gets in. Kit then emails the link to `/speaker-visualizer`. It is friction for a lead magnet, not access control. After an update, raise `?v=N` in the iframe on both Circle pages so visitors load the new version.

## Keys

P hides the menu, F goes fullscreen, D shows all details, arrow keys move between demos, and 1 to 9 and 0 jump to the first ten demos.
