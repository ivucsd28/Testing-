# SIC website: notes for AI coding agents

The Startup Incubator Club (UCSD) site: a terminal-style landing page, a program info page, an application form, and privacy and terms pages. Read this before changing anything.

## Stack and deploy

- Plain static HTML, CSS and vanilla JS. No build step, no framework, no `package.json`, no dependencies. Don't add any.
- Hosted on Vercel. **Every push to `main` deploys to production** (https://sic-website-v2.vercel.app). Work on a branch and open a pull request: Vercel posts a preview link, and James merges once it looks right.
- `vercel.json` only turns on `cleanUrls`, so `/info` serves `info.html`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home. A small 3D renderer draws a light bulb in ASCII characters, then types the `/goal` banner and shows the Apply button and tagline. Its prompt accepts only `/info`. |
| `info.html` | Program info. The paragraph in `#copy` "streams" in word by word, and each word glows like a nixie tube. A blurred `<canvas id="light">` paints the glow behind it. |
| `apply.html` | The application: an embedded Tally form (`Dq157E`) inside an ASCII frame. |
| `privacy.html`, `terms.html` | Privacy and terms for the site, the application and the founder hub. Long text in an `<article class="doc">`, opened by `/privacy` and `/terms`. Still **drafts**: see below. |
| `term.js` | Shared by every page: the command prompt (`SICTerm`), the `/help` list, the command text, and the ASCII boxes and rules. |
| `term.css` | Shared look: colours, title bar, prompt, output lines, footer, and the `.doc` text pages. |

## Common changes

- **Text for `/mission`, `/partners`, `/history`:** edit `TEXT` near the top of `term.js`, one string per output line.
- **Where `/talent` goes:** set `TALENT_URL` in `term.js`. While it's empty, `/talent` prints "coming soon.".
- **A new command:** add it to `commands` in `SICTerm` (or to `TEXT` if it only prints), and add a line to `HELP`. Lines in `HELP` are padded so the descriptions line up.
- **The /info paragraph:** edit the text inside `<p id="copy">` in `info.html`. Keep `<span data-max=".38">I think</span>` (a dim bulb) and `<span data-hot>I know.</span>` (the brightest one). The script wraps every word in a span itself, so don't add any.
- **Privacy or terms text:** edit the `<article class="doc">` in `privacy.html` or `terms.html`, and update its "Last updated" date. Each `## ` heading is an `<h2>`; `term.css` adds the `## `.
- **The application questions:** change them in Tally, not here. The form's dark colours and mono font come from the form's theme in Tally (free plan, so there's no custom CSS).

## Rules that keep things working

- **Don't change the home page's layout without asking James.** `fitBulb()` in `index.html` sizes the bulb and banner to whatever room is left. Anything added near the bulb or Apply shrinks it, and on short phones the banner overflows. The home output area (`#log`) is capped at 26vh for the same reason, which is why `/help` and the longer commands only work from the info page on.
- **Keep the footer identical on every page.** The hint row under the prompt is identical on info, apply, privacy and terms. Home's shows only `[/info]` on purpose. The footer has no Privacy or Terms link yet: on phones it would wrap to a second line and shrink the home bulb, so ask James first.
- **Keep `?scout=` referrals working.** Scouts share links like `/apply?scout=name`. `term.js` adds the page's query string to the `.btn` links between pages and to typed commands like `/apply`, `index.html` adds it to the Apply button, and `apply.html` passes it into the form's hidden `scout` and `lead` fields. Test any link or navigation change with a query string attached.
- **Put output on screen with `textContent` only**, never `innerHTML`: people type into the prompt.
- **Let `term.js` draw ASCII boxes and rules.** Put `data-frame` (or `data-frame="shadow"`) on a box and `data-rule` on a dashed line. `term.js` sizes them in whole characters and redraws them on resize and after the font loads. Don't hand-type their width.
- **Keep the font JetBrains Mono, with ligatures off** (`font-variant-ligatures: none` in `term.css` and on the home page's art). The ASCII art depends on every character being the same width.
- **Keep `prefers-reduced-motion` working:** each page has a no-animation path.
- **Privacy and terms are drafts until James and a legal reviewer sign off.** Every guess is wrapped in `<mark class="tbd">`, a yellow box at the top says DRAFT, and `<meta name="robots" content="noindex">` keeps them out of search. When they're signed off, remove all three and set the date. Don't turn a guess into a statement without an answer from James.
- **Keep `privacy.html` true.** If a change adds something that collects data or sends it somewhere (analytics, cookies, a new form field, a new service or font host), update `privacy.html` in the same pull request. The same goes for the founder hub: if it changes what founders' data is used for or who sees it, the privacy page changes too.
- **`[ Log in ]` does nothing on purpose** until the founder dashboard is deployed (see the comment in the footer).
- **The two money figures differ on purpose:** the home tagline says "$35k" and the /info text says "$30K". James chose both. Don't "fix" either one.
- **No secrets in the repo.** `.env*` and `.vercel` are git-ignored, and the repo is public.

## Testing a change

No test suite. Serve the folder (`python -m http.server 5500`, then open http://127.0.0.1:5500) and check:

- These window sizes: 390×760 (phone), 375×667 (small phone), 1366×657 (short laptop) and 1280×800.
- Home loads, the bulb lights, the banner types out, and nothing overlaps or runs off the screen. Typing `/info` opens the info page; anything else answers "type /info to start.".
- On the info page, `/help` lists every command and each one answers.
- `/privacy` and `/terms` open their pages, the text scrolls, and the prompt at the bottom still works.
- `/apply?scout=test`: the form loads, and links between pages keep `?scout=test`.
- The footer and hint row look the same on every page they should.
