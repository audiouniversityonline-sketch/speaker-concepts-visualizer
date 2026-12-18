# Speaker Concepts Visualizer

Ten interactive demos for the Audio University video on small speaker design, sponsored by Guitar Center, using the IK Multimedia iLoud Micro Monitor 2: Speaker basics, Speaker excursion, Speaker cabinets, The box is an air spring, Hofmann's Iron Law, Port tuning, Sealed vs ported, Port noise, DSP, Frequency response spec and SBIR. Built as the on-camera visual aid for that video.

The speakers in the demos are generic, modeled with textbook physics (Thiele/Small box models, Helmholtz port tuning, image-source wall reflections). They are not measurements of any product.

Single HTML file, no build step. Everything is drawn in the browser on canvas. It loads nothing from other sites.

## Files

- `index.html` is the whole app.
- `src/` holds the five parts that `index.html` is made from. To rebuild after editing them, run `cat src/part1.html src/part2.js src/part3.js src/part4.js src/part5.js > index.html`.
- `fonts/` holds Jost 400, 800 and 800 italic (SIL Open Font License, see `fonts/OFL-Jost.txt`). The CSS lists Futura PT first, so the page shows Futura PT only on a computer where it is installed. Futura PT is never served from this repo.
- `img/crest-on-dark.svg` is the Audio University crest from the brand guidelines.

## Keys

P hides the menu, F goes fullscreen, D shows all details, arrow keys move between demos, and 1 to 9 and 0 jump to the first ten demos.
