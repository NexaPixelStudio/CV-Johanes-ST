# Johanes Suak Tiwa: Redesign Audit and Blueprint

Phase 1 (audit) and Phase 2 (blueprint) of the master prompt. **No source files were changed in this phase.**
Audited on 8 December 2026, against `main` at `fe5ed7a` and the live site https://nexapixelstudio.github.io/CV-Johanes-ST/.

Each finding below says how it was established:

- **[tested]**: run in a real browser on the live site.
- **[source]**: read from the code or the data.
- **[not tested]**: not checked yet, and says why.

---

## Part A: Audit

### A1. What exists

| Area | Finding |
|---|---|
| Stack [source] | Static SPA. `index.html` (44 lines), `css/style.css` (757), `js/app.js` (377), `js/data.js` (568). No build step. Lenis 1.3.26 from jsDelivr CDN. Hanken Grotesk from Google Fonts. |
| Routing [tested] | Hash routes: `#/`, `#/system`, `#/creative`, `#/operations`, `#/projects`, `#/projects/<discipline>`, `#/project/<id>`, `#/about`, `#/contact`, and a 404 view. All 11 routes tested render the right `<h1>` and `document.title`. Back, forward, refresh and deep links work. Unknown routes show "Page not found". |
| Content [source] | 30 projects, 8 experience entries, 4 stats, 5 skill groups, education, languages. Disciplines: System 24 projects / 14 capabilities, Creative 14 / 15, Operations 19 / 46. |
| Portrait [source + tested] | 1 PNG (628 KB) plus 9 WebP effect layers (≈1.0 MB): 3 tints, 3 lamps, 3 lamp-lights. SVG hit areas with `aria-label`s. Keyboard focus reaches all three zones. |
| Assets [source] | Project images exist for only two projects: WE COUNT (2 screenshots) and Warehouse Equipment Design (4 renders). |
| History [source] | 5 commits. The flat restyle (`370a114`) was reverted in `fe5ed7a` at your request. The current look is the glow/icon/gradient version. |

### A2. Prioritised findings

#### Critical

*None.* There are no broken routes, broken images, console errors or horizontal overflow on any page at any of the 8 tested sizes [tested].

#### High priority

1. **Project detail pages show empty sections** [tested + source]. The template always renders "Objectives / Challenges / Solutions / Results" and prints *"Not documented yet."* when a field is empty (`js/app.js:183`).
   - `challenges` is empty in **30/30** projects, `results` in 25/30, `objectives` in 24/30, `solutions` in 18/30.
   - Example: `#/project/unifyra-app` shows 3 empty sections; `#/project/kpi-scorecard` shows 1.
   - This is the single most visible credibility problem.
2. **Capability chips link to nothing** [tested]. **28 capabilities** have no related project but are still clickable links:
   - System: 1
   - Creative: 6 (for example *Interior Design*, *Creative Direction*)
   - Operations: 21 (for example *Stock Accuracy*, *FIFO & FEFO*, all four marketplace operations)
   - The master prompt (6.2) asks that these not be clickable.
3. **Almost no real visual evidence** [source]. 28 of 30 projects have no image. Cards and detail pages fall back to drawn title covers. Strong existing material is not used yet, for example screenshots of Unifyra, the BCL WMS web, BBCON and the company profile. Those would have to come from you.
4. **No social or SEO metadata** [tested]. No Open Graph tags, no Twitter card, no canonical, no favicon (`favicon.ico` → 404), no `robots.txt` (404), no `sitemap.xml` (404), no structured data.
   - Hash routing means every page shares one URL as far as crawlers and link previews are concerned.
5. **Focus is not moved on route change** [tested]. After navigating, `document.activeElement` stays on `<body>`. Screen-reader and keyboard users get no signal that the page changed. `<main id="view" tabindex="-1">` exists, so the fix is small.

#### Medium priority

6. **The visual language is the "generated portfolio" look the master prompt forbids (Part 11)** [source + earlier inspector run].
   - Gradient surfaces, conic-gradient icon rings, glows that follow the cursor, neumorphic buttons, tiny letter-spaced capitals, and repeated icon circles.
   - The automated design inspector measured 11 FAIL on the home page before the flat test.
   - **Conflict to resolve:** you asked to bring these elements back after the flat restyle, yet the master prompt bans them. See Decision 1 below.
7. **Same layout for every project** [tested]. 30 identical cards, and the home page shows only 3 projects. There is no "selected work vs. archive" split (master prompt 6.3).
8. **First load weight** [tested]: about **1.66 MB transferred, 24 requests**, `load` at 1.38 s on a desktop connection.
   - Most of it is the portrait stack (PNG 628 KB plus about 1 MB of WebP layers), all loaded on every device.
   - The PNG has no WebP or AVIF version.
9. **External runtime dependencies** [source]. Lenis loads from a CDN and fonts from Google. Both fail softly; the code already guards Lenis. That is acceptable, but self-hosting removes two third-party hosts.
10. **Small tap targets on phones** [tested].
    - The document links on workspace pages are 23 px high (13–15 per workspace page).
    - The footer links are about 20 px.
    - The recommended minimum is 44 px.

#### Cosmetic

11. **Tagline length** [tested]. The hero `<h1>` (*Think in systems. Create with vision. Execute with precision.*) runs to 6 lines at 1440 px and 5–6 lines on phones.
    - It is the only explanation on the first screen. *Warehouse & Operations Lead* does not appear until About.
12. **Font sizes** [earlier inspector run]. 15 different sizes are in use; a system needs about 6.
13. **Lighthouse not run** [not tested]. Lighthouse is not installed here.
    - Real scores will come in Phase 6, by installing it with your approval or by running Chrome DevTools > Lighthouse yourself.
    - The 90/95/95/95 targets are not yet measured.

### A3. Responsive results [tested]

Every route was swept at 1920×1080, 1440×900, 1280×800, 1024×768, 768×1024, 430×932, 390×844 and 360×800:

- Horizontal overflow: none, at any size or route.
- Menu: collapses at ≤1080 px.
- About: stacks into one column at ≤1080 px (fixed in `c3b90ba`).
- Workspace document list: long file names wrap (fixed in `c3b90ba`).
- **Not tested:** real devices, landscape phones, Safari/iOS. Only Chromium device emulation was used.

### A4. Content consistency to verify (not changed, only flagged)

| # | Item | Why it needs you |
|---|---|---|
| C1 | Role says **"Warehouse & Operations Lead"**; the current job says **"Head Warehouse"** (PT Warisan Heline Indonesia). | Which one leads the home page? |
| C2 | Heline period is **"2026 – Present"** with no start month and no city. Filmore Health runs **Oct 2025 – May 2026**. | Start month and city, to avoid a visible overlap. |
| C3 | No entry between **Feb 2023 and Oct 2023**. | Leave as is, or add something real. |
| C4 | Figures (3,260 m², 45 staff, 65 clients, 321,000+ units, 3,800+ SKUs, >98% SLA and accuracy, −20% picking errors) come from the CV and are attributed to **Shipper**. | They stay attributed. Confirm they may stay public. |
| C5 | **Status** is empty for 17 projects and **year** for 11. Statuses in use: In use 4, In development 4, Completed 3, Built 1, "Packaged for Chrome Web Store" 1. | A status is needed for each project that gets featured. |
| C6 | `bcl-wms` (Android) and `bcl-wms-web` both exist; `brancheeline-wms2` also exists. Unifyra appears to supersede BCL WMS. | Should these group into one *Unifyra Warehouse Platform* case study, with the old versions as its history? |
| C7 | Downloadable CV. The file `CV_Johanes_Suak_Tiwa_EN2.pdf` exists but **still contains the phone number**, which you chose not to publish. | A version without the phone is needed before offering a download. |

### A5. Preserve / improve / redesign / remove

- **Preserve:**
  - The portrait concept and its layered fx, the three colours, and the hash URLs (all links keep working).
  - The `data.js` and `app.js` split, the motion infrastructure, and all 30 projects.
- **Improve:**
  - Portrait loading (WebP/AVIF, and lighter on phones).
  - Focus management, tap targets, metadata.
- **Redesign:**
  - Home hero copy and composition, the project archive, the project detail template, workspace pages, About, Contact.
  - The visual system: type, colour and components.
- **Remove:**
  - "Not documented yet" blocks and dead capability links.
  - Neumorphic buttons, glows that follow the cursor, and repeated icon rings (pending Decision 1).

---

## Part B: Blueprint

### B1. Positioning (one sentence the whole site proves)

> **Warehouse lead who builds the systems his warehouse runs on, and designs them so the floor team actually uses them.**

The tagline *One body. Two minds. Three dimensions of expertise.* stays as the brand line. It sits **under** a plain statement of who and what, so a recruiter knows the answer within five seconds.

### B2. Information architecture (URLs unchanged)

```
Home (#/)
├─ System & Technology (#/system)        → its projects, capabilities with evidence only
├─ Creative & Design (#/creative)
├─ Warehouse & Operations (#/operations)
├─ Work (#/projects)                     → Selected work (6) + Complete archive (all 30, filter + search)
│   └─ Case study (#/project/<id>)       → adaptive sections, only what is real
├─ About (#/about)                       → career narrative, figures, tools, education, languages
└─ Contact (#/contact)
```

### B3. Home wireframe

```
┌──────────────────────────────────────────────────────────────┐
│ Johanes Suak Tiwa      System  Creative  Operations  Work  About   [Contact] │
├──────────────────────────────────────────────────────────────┤
│ (dark, obsidian)                                             │
│  JOHANES SUAK TIWA                      ┌─────────────────┐  │
│  Warehouse lead who builds the          │  signature       │  │
│  systems his warehouse runs on.         │  portrait        │  │
│  [See the work]  [Professional profile] │  (3 zones)       │  │
│  One body. Two minds. Three dimensions. └─────────────────┘  │
├──────────────────────────────────────────────────────────────┤
│ (ivory) THE THREE DIMENSIONS: one editorial row per discipline│
│  System & Technology ........ 24 projects   → (hover = portrait lights that zone)
│  Creative & Design .......... 14 projects   →
│  Warehouse & Operations ..... 19 projects   →
├──────────────────────────────────────────────────────────────┤
│ (dark) HOW THEY CONNECT: the existing 4-step flow, kept       │
├──────────────────────────────────────────────────────────────┤
│ (ivory) SELECTED WORK: 1 large + 2 medium + 3 small, varied   │
├──────────────────────────────────────────────────────────────┤
│ (dark) FIGURES FROM THE FLOOR: 5+, 45, >98%, −20% (attributed)│
├──────────────────────────────────────────────────────────────┤
│ Footer: name at full width, email, LinkedIn, routes           │
└──────────────────────────────────────────────────────────────┘
```

### B4. Page plans

- **Discipline pages** keep the pinned zooming portrait, with one visual treatment each:
  - **System:** precise, a grid of thin columns, the project list with tools.
  - **Creative:** large images first; equipment renders and WE COUNT screens shown big.
  - **Operations:** a figures band plus SOP, layout and KPI work.
  - On all three, capabilities appear as plain text in two groups: *with projects* (links) and *also experienced in* (not links).
- **Work:**
  - *Selected work*: 6 projects in an editorial layout with mixed sizes.
  - *Archive*: a compact list (title, disciplines, year, status), with the three filters plus a text search. Search is worthwhile at 30 items.
- **Case study:** adaptive template. It renders only the sections that have data:
  - Overview, Context, Problem, My role, Scope, Approach, Tools, Implementation, Results, Documentation.
  - Missing fields are listed in a hidden-from-visitors checklist (`docs/redesign/content-gaps.md`), never shown as "Not documented".
- **About:** career as a vertical timeline with increasing responsibility, figures, tools, education, languages, and a short philosophy paragraph written from your own wording.
- **Contact:**
  - Email, LinkedIn, Jakarta.
  - CV download only after C7 is resolved.
  - Three intents (hiring, collaboration, networking), each a `mailto:` with a written subject line.

### B5. Colour system

| Token | Value | Use |
|---|---|---|
| `--obsidian` | #111214 | dark sections, ground |
| `--charcoal` | #191A1D | dark surfaces |
| `--ivory` | #F1EEE8 | light sections |
| `--paper` | #F8F7F3 | light surfaces |
| `--ink-dark` | #16171A | text on ivory |
| `--ink-light` | #F2F2EF | text on obsidian |
| `--grey` | #94969A | secondary text (on dark only; a darker #5E6066 on ivory for contrast) |
| `--system` | #C7B28A champagne / #927A58 bronze on ivory | System accent (moves away from bright #E8B931) |
| `--creative` | #3D6BD9 refined cobalt | Creative accent |
| `--operations` | #3F8F6E mineral green | Operations accent |

The portrait tints keep the current gold, blue and green. They are baked into the WebP layers, and changing them means re-baking with `tools/fx-recipe.js`. Decision 3 asks whether to re-bake.

### B6. Typography

- **Display: Newsreader** (Google Fonts, OFL). An editorial serif with optical sizes, used only for large headlines and big figures. Readable, not thin.
- **Text: Hanken Grotesk** (already used) for body, navigation and labels.
- **Scale:** 6 steps (display, h1, h2, lead, body 17px, small 14px). Body never below 16px. No tracked micro-capitals.

### B7. Components

- Plain bar navigation with an active indicator that slides.
- One button style: solid, square, small radius. A secondary text link with an arrow.
- Editorial rows instead of cards for disciplines and the archive.
- Images square-cornered on ivory and lightly rounded on dark.
- No glass, no icon rings, no glows at rest.

### B8. Project presentation

- **Featured candidates** (status must be confirmed, C5):
  1. Unifyra Warehouse Platform (app + hub + portal + design, *In use*)
  2. Warehouse Equipment Design (renders exist)
  3. WE COUNT (screens exist)
  4. Warehouse Layout 2D & 3D / Floor Plan
  5. KPI Scorecard & Forecasting
  6. Heline EOMS (*In development*, labelled so)
- **Grouping:** this is editorial only, and each grouping is confirmed with you first (C6).

### B9. Motion storyboard

1. **Opening (under 1.2 s, never blocks reading):** the name rises line by line, the portrait opens with a mask, then the three zones light in turn. This builds on the existing intro.
2. **Scroll:** sections switch between dark and ivory as each scrolls in, images reveal with a clip-path, the timeline line draws on About, and the portrait zooms on discipline pages (existing).
3. **Interaction:**
   - Hovering a discipline row lights its zone on the portrait (existing link).
   - Project images scale slightly on hover.
   - The primary CTA is magnetic, on pointer devices only.
4. **3D:** **not recommended.** The portrait already is the brand object. A WebGL piece would add about 150 KB+ of JavaScript and GPU cost, and could look like the "random 3D object" the prompt forbids.
5. All motion uses transform and opacity only, with full reduced-motion fallbacks and no scroll hijacking. Lenis stays optional.

### B10. Performance, SEO and accessibility plan

- **Portrait:**
  - Convert the PNG to WebP/AVIF.
  - Phones load the colour photo plus tints only, and fetch the lamps on first interaction.
  - Expected saving is about 0.8 MB on phones. This will be measured, not promised.
- **Fonts:** self-host the two families with `preload` (removes the Google hosts).
- **SEO with GitHub Pages and hash routes:**
  - Add OG, Twitter, canonical, favicon, `robots.txt`, `sitemap.xml`, and Person JSON-LD.
  - Optional: a small Node script (`tools/prerender.js`) that writes `/about/index.html`, `/projects/<id>/index.html` and so on, each with its own title, description and OG image, that then load the same app. Old `#/` links keep working. See Decision 4.
- **Accessibility:**
  - Move focus to `<main>` on route change, and announce the page title.
  - 44 px tap targets.
  - Contrast checked on both ivory and obsidian.
- **Lighthouse:** run before and after in Phase 6, and report the real numbers.

### B11. How the work will be delivered

- All work goes on a **new branch `redesign`**. `main` and the live site stay untouched until you approve.
- Preview on localhost. Optionally a second GitHub Pages preview, but Pages serves one branch, so the preview stays local unless you say otherwise.
- Phases 3–6 follow the master prompt. Each phase ends with screenshots at desktop, tablet and phone.

---

## Decisions needed before Phase 3

1. **Visual language.** The master prompt bans icon rings, glows and gradients (Part 11), but you asked to bring them back yesterday. Which wins: the master prompt's restrained editorial direction, or keeping today's glow look?
2. **Ivory sections.** Alternating dark and ivory sections (prompt 4.1) is a large change from today's all-dark site. OK?
3. **Accent colours.** Move to champagne, cobalt and mineral green (prompt 4.2), and re-bake the portrait tints to match? Or keep the current gold, blue and green on the portrait only?
4. **SEO pages.** Add generated static pages per route (better link previews and indexing; adds `tools/prerender.js` and generated HTML files), or metadata only?
5. **Content answers.** C1–C7 above, especially the Heline start month and city (C2) and whether a CV without the phone number can be offered for download (C7).
6. **Screenshots.** Can you supply real screenshots (Unifyra app, BCL WMS web, BBCON, company profile, EOMS) with customer data blurred? Without them those case studies stay text-only.
