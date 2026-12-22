# SIC startup jobs: notes for AI models

A jobs board with two dashboards. Operators browse roles, fill a cart and follow applications. Founders see
companies, funding and hiring, and follow the ones they care about. Next.js 15 on Vercel, no database.

## The two data files

| File | What it holds | Who changes it |
| --- | --- | --- |
| `data/companies.json` | Every company: description, Y Combinator, funding, where its jobs are listed, sources | You, by hand |
| `data/jobs.json` | Every open role with its posting date | `npm run data:refresh` only. Never edit it by hand |

The live site exports both together at `/api/data`.

## Keeping it up to date

Do this when asked to update the board. Monthly is enough for funding; jobs mostly update themselves.

1. **Roles from live boards** need nothing. The site rereads them every six hours.
2. **Companies with `jobSource.type: "manual"`** need a person or model to open `careersUrl` and update `manualJobs`:
   remove roles that are gone, add new ones, set `firstSeenAt` to today for new roles, keep it for old ones.
3. **Funding:** search the news for each company since its `checkedAt`. Update `funding` and add the article to `sources`.
4. Set `checkedAt` to today on every company you actually checked, and on no others.
5. Run `npm run data:check`, then `npm run data:refresh` if you have network access, then `npm test`.

### Rules for the data

- **Never guess.** Use `null` for anything you couldn't confirm, and `"Undisclosed"` for unknown funding.
- **Posting dates:** `postedAt` is only a date the listing shows. If it shows none, use `null`. The site then says
  "Posting date not shown, first seen ...".
- **Every number about money needs a link in `sources`.**
- **`identity.confidence`** says how sure we are that this is the right company: `confirmed`, `likely`, `unsure`, or
  `unidentified` (nothing found; the profile shows as pending). Anything but `confirmed` needs an `identity.note`.
- **`jobSource.coverage`:** `full` (every open role), `partial` (some, say which in `note`), `none` (checked, nothing open),
  `unknown` (couldn't be read). Never use `none` when the list just failed to load.
- **Y Combinator:** check https://raw.githubusercontent.com/yc-oss/api/main/companies/all.json and match on website, not only name.
- **This repository and site are public.** Never add private notes: how SIC knows a company, calls, contacts, credits or deals.
- Descriptions are 60 to 180 plain words: what they make, who uses it, how they earn money. No hype.

### Adding a company

Copy an existing entry, give it a new `id` (lowercase, dashes), and fill every field. Look for a public job board first:

| `type` | `board` is the name in |
| --- | --- |
| `ashby` | jobs.ashbyhq.com/**name** |
| `greenhouse` | job-boards.greenhouse.io/**name** |
| `workable` | apply.workable.com/**name** |
| `gem` | jobs.gem.com/**name** |
| `teamtailor` | the careers host itself, such as careers.example.com |
| `amazon` | not used. San Diego, internship and early career roles at AWS only |
| `manual` | not used. List the roles in `manualJobs` |

With a live board, `manualJobs` is only a fallback and can stay `[]`. To support a new kind of board, add a reader to
`lib/sources.mjs` and a test to `tests/board.test.mjs`.

**Don't change a company's `id`, or how job ids are made in `normalizeJobs`.** People's carts and applications point at them.

## Code map

- `lib/sources.mjs` reads job boards. A board that fails never empties the list: the last saved roles stay.
- `lib/classify.mjs` turns titles into kind of work, level, remote and San Diego.
- `lib/board.ts` serves the data to pages, cached for six hours.
- `lib/state.ts` holds the application statuses and merges two devices' changes, newest change per job winning.
- `lib/store.ts` and `lib/auth.ts` keep accounts, one private file each in Vercel Blob. Locally they go in `.local-store/`.
- `components/Store.tsx` is the cart and tracker in the browser. Signed-out visitors save to that browser only.

- `components/Prompt.tsx` is the command prompt on every page; `lib/commands.ts` decides what each command does.
- `lib/bulb.ts` and `lib/banner.ts` draw the home page's light bulb and big letters in characters.

## The look

It copies the SIC website (sic-website-v2: `term.css`, `term.js`, `index.html`). Keep the two alike.

- One font, JetBrains Mono, with ligatures off. No rounded corners, filled cards, pills, icons or shadows.
- Boxes are drawn in characters: put `<Frame />` first inside a positioned element (`<Frame shadow />` for the main action).
  Section headings use `className="sec"`. List rows get their dashed line from CSS. Never type a line's width by hand.
- `.btn` draws its own `[ ]`, `.chip` its `[x]`, `.btn.main` its `->`. Labels hold plain words only.
- Orange is for the main action, the current page and key numbers. One orange box per page.
- `--line` and `--rule` are for decoration only. Text people need to read is `--lavender` or `--soft`.
- Under reduced motion the bulb holds still, already lit.

## Rules for the code

- Show outside text through React only, never `dangerouslySetInnerHTML`. Job links must start with http.
- Every write goes through `readBody` or `sameSite` in `lib/http.ts`.
- Accounts hold a username and password hash, with no email. There is no password reset yet.
- Saving uses the Blob store's free monthly write allowance, so keep the short delay before saves in `Store.tsx`.
- Check pages at 390 px and 1280 px wide.

## Commands

`npm run dev`, `npm test`, `npm run typecheck`, `npm run build`. Node 24. No environment variables are needed locally.
On Vercel, a private Blob store must be connected to the project.
