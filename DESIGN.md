# gongeo.us Design System

## Purpose

This document describes the visual direction of gongeo.us across marketing, catalog, tracker, statistics, and utility surfaces. It is a guide, not a contract: the look of the live site and the owner's judgment come first. When something looks right but disagrees with this document, update the document.

The design language is **Luminous Whimsy**: soft, magical, and polished, with enough structure and contrast to support dense game data. The interface should feel inspired by _Infinity Nikki_ without competing with its artwork.

## Design Principles

1. **Game art leads.** UI surfaces frame imagery rather than overpowering it.
2. **Soft does not mean faint.** Pastels create atmosphere; text, controls, focus states, and data remain clear.
3. **Whimsy is selective.** Gradients, glows, and motion emphasize navigation, primary actions, and celebratory moments—not every element.
4. **Dense tools stay orderly.** Catalog filters, trackers, and charts use consistent spacing, grouping, and hierarchy.
5. **Light and dark are equal modes.** Neither mode is a simple color inversion, and both must preserve hierarchy and readability.

## Foundations

### Typography

- **Primary family:** Outfit, with `ui-sans-serif`, `system-ui`, and `sans-serif` fallbacks.
- **Supported weights:** 400, 500, 600, and 700.
- **Body:** 400 for normal copy; 500 for compact labels or emphasized metadata.
- **Headings:** 600 by default; 700 for page titles and hero headings.
- **Labels and controls:** 500 or 600.
- Avoid weights above 700. Do not use `font-extrabold` or `font-black` in product UI.
- Use tabular numerals for changing statistics, counts, pull totals, and aligned numeric comparisons.

Recommended type scale:

| Role             | Size    | Line height | Weight  |
| ---------------- | ------- | ----------- | ------- |
| Hero title       | 36–48px | 1.25        | 700     |
| Page title       | 24–30px | 1.25        | 700     |
| Section title    | 20–24px | 1.3         | 600     |
| Card title       | 14–18px | 1.35        | 600     |
| Body             | 14–16px | 1.5         | 400     |
| Supporting text  | 12–14px | 1.45        | 400–500 |
| Compact metadata | 10–12px | 1.35        | 500–600 |

Do not place essential text below 10px. Use 12px or larger where space allows, and reserve 10px for space-constrained names, labels, and metadata.

### Color

#### Brand and interaction

These values drive Naive UI and charts. Tailwind utilities use Tailwind's own palette; its hues differ slightly and that is fine, so do not override the palette to match.

| Token               | Value     | Use                                                 |
| ------------------- | --------- | --------------------------------------------------- |
| Action Rose         | `#F43F5E` | Primary actions, active navigation, selected states |
| Action Rose Hover   | `#FB7185` | Hover and supplementary brand accents               |
| Action Rose Pressed | `#E11D48` | Pressed states and strong emphasis                  |
| Soft Rose           | `#FFF0F3` | Gentle highlights and secondary tinted surfaces     |
| Info Indigo         | `#6366F1` | Informational states and secondary data accents     |
| Success Emerald     | `#10B981` | Success and positive status                         |
| Warning Amber       | `#F59E0B` | Warnings, caution, and five-star chart accents      |
| Error Red           | `#EF4444` | Errors and destructive status                       |

#### Light mode

| Token           | Value     | Use                                         |
| --------------- | --------- | ------------------------------------------- |
| App Background  | `#F8FAFC` | Page canvas                                 |
| Primary Surface | `#FFFFFF` | Floating controls and high-emphasis content |
| Tinted Surface  | `#F5F0FA` | Cards and grouped data regions              |
| Border          | `#DDD2E8` | Card and section boundaries                 |
| Primary Text    | `#0F172A` | Headings and body text                      |
| Secondary Text  | `#475569` | Supporting copy and metadata                |

#### Dark mode

| Token            | Value     | Use                                  |
| ---------------- | --------- | ------------------------------------ |
| App Background   | `#101014` | Page canvas                          |
| Primary Surface  | `#1E2035` | Cards and grouped data regions       |
| Elevated Surface | `#24263D` | Menus, popovers, and raised controls |
| Border           | `#3A3858` | Card and section boundaries          |
| Primary Text     | `#F8FAFC` | Headings and body text               |
| Secondary Text   | `#CBD5E1` | Supporting copy and metadata         |

Pastel fills and translucent surfaces must not be the only indicator of state. Pair color with text, an icon, a border, or another visible cue.

#### Text shades

The 500 steps are fill colors: use them for icons, rings, badges, and charts. Colored text keeps the same bright hue, one notch firmer in light mode and one step lighter in dark mode. Do not push it to 700 or 800 steps: gold turns brown, sky turns navy, and light mode loses its pastel feel.

| Role               | Light       | Dark            | Use through                              |
| ------------------ | ----------- | --------------- | ---------------------------------------- |
| Star Crown         | Violet 500  | Violet 400      | `text-quality-8`                         |
| Quality 6          | Fuchsia 700 | Fuchsia 400     | `text-quality-6`                         |
| 5★                 | `#EA8A06`   | Amber 400       | `text-quality-5`                         |
| 4★                 | `#0B96D8`   | Sky 400         | `text-quality-4`                         |
| 3★                 | Teal 600    | Teal 400        | `text-quality-3`                         |
| 2★                 | Slate 500   | Slate 400       | `text-quality-2`                         |
| Links, rose labels | Rose 600    | Rose 400 or 300 | `text-rose-600`, `--accent-text-primary` |
| Stat labels, hints | Slate 500   | Slate 400       | `text-slate-500 dark:text-slate-400`     |
| Input placeholders | `#7C8BA1`   | Slate 400       | `placeholderColor` in `app.vue`          |

- In scripts and inline styles, use `getQualityTextColor` for rarity text and `getQualityColor` for fills and charts.
- The variables live in `global.css` and follow the theme class, so server and client render the same markup.
- Prefer `slate-*` for neutrals in new code; `gray-*` is legacy.
- Rarity text sits below 4.5:1 in light mode by choice; always pair it with a star, crown, or label. Style tags keep white text on pastel to match the game.

### Atmospheric Gradients

- The app shell uses a restrained violet → rose → peach gradient with translucency and backdrop blur.
- Page canvases may use a soft radial violet glow near the top, fading into the app background.
- Hero headings may use fuchsia → pink → rose when the surrounding hierarchy remains simple.
- Dark gradients should use deep indigo, plum, and burgundy at low saturation.
- Limit each screen to one dominant atmospheric gradient. Functional content areas should stay calm enough for data and imagery to read clearly.

### Data Visualization Palette

Charts may extend beyond the brand palette when categories must remain distinguishable:

- Amber `#F59E0B`
- Sky `#0EA5E9`
- Teal `#14B8A6`
- Indigo `#6366F1`
- Violet `#8B5CF6`

Never rely on color alone to distinguish a series. Use legends, labels, shapes, or patterns, and verify chart colors in both themes.

### Spacing and Layout

- Use a 4px base grid.
- Common spacing steps: 4, 8, 12, 16, 24, 32, 48, and 64px.
- The fixed desktop header is 56px high.
- Use a 1280px maximum width for broad catalog and dashboard surfaces.
- Use a 1024px maximum width for reading-focused pages and footer content.
- Page gutters are 16px on small screens and 20–24px on larger screens.
- Prefer visible section separation over tightly stacking unrelated controls.

### Radius

Use radius as a hierarchy, not a single universal value:

| Token    | Value | Use                                                |
| -------- | ----- | -------------------------------------------------- |
| Compact  | 6px   | Dense inputs, thumbnail frames, compact controls   |
| Small    | 8px   | Item and outfit cards, menu items, chart internals |
| Medium   | 12px  | Menus, popovers, and grouped controls              |
| Standard | 16px  | Cards, panels, modals, and major sections          |
| Feature  | 24px  | Search overlays and high-emphasis feature surfaces |
| Pill     | 999px | Tags, segmented options, rounded buttons           |

### Elevation

- **Resting surface:** border plus little or no shadow.
- **Soft card:** `0 4px 20px rgb(15 23 42 / 0.05)`.
- **Interactive lift:** `0 8px 20px rgb(244 63 94 / 0.20)` with a small upward translation.
- **Popover/overlay:** `0 12px 48px rgb(244 114 182 / 0.15)` in light mode; use a neutral near-black shadow in dark mode.
- Avoid stacking a strong border, saturated glow, and heavy shadow on the same element.

## Components

### App Shell and Navigation

- Use the 56px translucent gradient header with backdrop blur.
- The logo and product name anchor the left side; grouped navigation is centered on desktop; utilities sit on the right.
- Top-level navigation items use pill-shaped hover and active states.
- Dropdown menus use an opaque elevated surface, 12px radius, a subtle border, and clear row hover states.
- The mobile header keeps the product identity visible and moves navigation into a drawer.

### Buttons

- **Primary:** Action Rose fill, high-contrast text, pill shape, and a visible focus ring.
- **Secondary:** light or tinted surface, rose border or text, and lower elevation.
- **Quiet/icon:** transparent at rest with a clear hover surface and an accessible label.
- **Size by role:** `small` (28px, 32px below 1024px) for toolbars, filters, icons and card actions; `medium` (34px, 36px below 1024px) for dialog footers, side panels, empty pages and page errors; `large` (40px everywhere) for the main action of a form or step, such as sign in, submit, vote or start. Landing calls to action are 44px. Buttons that share a row share a size.
- **Emphasis:** one solid rose button per group, tinted (`secondary`) for the next choice, quiet for the rest. Links to sibling pages are tinted.
- **Height:** filters and segmented controls use the same heights as buttons. The `--control-height-*` variables in `global.css` set them, and `--control-radius` keeps the pill ends, so do not add per-page heights. Below 1024px, `global.css` extends shorter buttons to a 40px tap area, so leave at least 4px between them. An icon-only button is never narrower than it is tall. Controls laid over small cards may show at 32px with a 40px tap area. Narrow pagination arrows stay 44px.
- Use shimmer only for rare, high-value primary actions. Respect reduced-motion preferences.
- Do not make every control pill-shaped; dense filters and icon controls may use compact or medium radii.

### Pagination

Use `AppPagination` for paged lists. Wide containers show 32px round buttons (40px below 1024px) with an Action Rose selection, showing every page up to seven. Longer lists use five slots: the first, current, and last pages with ellipses between. Omitted page numbers collapse into an ellipsis that opens a grid of the hidden pages (`AppPageMenu`); do not add a separate page field. Narrow containers show a page pill between 44px arrows that opens the same grid with every page. Keep it mounted and locked while loading: pulse the current page without dimming the rest, and use skeletons only before the first page count is known. Keep the count visible on a single page. Limit swipe to grids without drag interactions.

### Titles, Segments and Tabs

- Every page has exactly one `<h1>`. Editorial pages show it left-aligned with `page-title`; short account forms may center it. Dense tool and catalog pages render it with `sr-only` (`heading` on `CompendiumListingPage`). Search keeps its display title.
- **Segmented control:** choosing one of a few values. The selected segment is solid Action Rose with light text, in both themes. Use `n-radio-group` with `role="radiogroup"`, or `n-button-group` with `role="group"` and `aria-pressed`. Give the group a label. Rarity segments keep their own fill.
- **Tabs:** moving between sibling pages or sections. Links in a `<nav>`, as in `BannerVoteSeasonHeader`: rose text and underline on the entry with `aria-current="page"`. Avoid `n-tabs`, which cannot be reached by keyboard.
- **Icon-only buttons:** a localized `aria-label` (include the subject when the button repeats, such as a banner name), a tooltip when the icon is not obvious, and `quaternary circle size="small"` for a real button (28px on desktop, 32px below 1024px). Avoid `text` on icon buttons: it drops the height and shrinks the target to the icon.
- **Tooltips:** use `n-tooltip`, never a native `title` attribute on an element. Skip the tooltip when its text is already visible, the icon is familiar (back, undo, search), or clicking opens a labeled popover. Use `n-ellipsis` for text that may be cut off.

### Cards and Panels

- Standard content panels use a tinted surface, 16px radius, a subtle border, and restrained elevation.
- Game-art cards may use 6–8px radii so the image remains visually dominant.
- Interactive cards may lift or scale slightly, but should not shift surrounding layout.
- Text placed over art requires a reliable fade or scrim. Essential labels must retain readable contrast across all images.
- Do not mix multiple radius styles within one repeated card set.
- **Expandable sections:** detail pages use `CollapsePills`: pills sized to their label, 36px high, stacked 8px apart with each panel opening under its pill. Lists of long labels, such as the FAQ, use `CollapseSection`: 44px rows without a fill, grouped in one 8px-radius outline with thin dividers. Both start closed with the chevron on the left.

### Landing Page

- The hero stage (`LandingOutfitStage`) shows the headline outfit of each current banner in arched windows, topped up to five with the banners that debuted most recently (reruns do not count). The selected look's banner art, heavily blurred, is the page's one atmospheric gradient.
- The selected figure stands in front of its arch, with only its head and headdress rising past the frame. Art wider than the arch (`WIDE_OUTFITS`) stays inside it. Windows glide in a straight, even line; where two trade depth, the front one's edge dissolves over the overlap so the swap does not flash. Figures stay centred in their windows; the front window may cover part of a side one. Frame, glow, and badge take the outfit's rarity color.
- The stage follows a drag and settles with a spring. The windows are the main control; two small arrows on the caption line are the only buttons, with no dots. It never moves on its own; the banner carousels below already do. No decorative stars or sparkles around it.
- The hero title is two rows in every locale, broken next to the game's name. It shrinks to fit rather than wrapping to a third row.
- Sections sit directly on the canvas under a 24px heading. Do not wrap them in an outer card.
- Repeated media share one size and framing at every width: one compendium card is open and the rest are equal (two fixed rows on phones), with the art itself never resizing, feature previews share one 112 × 96px frame, and the hero windows scale with their container.
- Compendium cards name their category in a strip below the art. Each strip has its own pastel tint, with the icon in a small round badge on the edge of the art. A label on the art reads as the name of the piece shown, as it does on the banners.
- Feature tiles share one construction: a pastel tint, a 112 × 96px framed preview, and the label below. Each tile has one hue and its preview is drawn in shades of it; only real art (portraits, outfits, the Whim-O-Matic) brings other colors. Hues match the compendium where the subject does. Hover brightens the border, adds a soft shadow, and plays one small motion under a second that hints at the tool (a lever pull, a piece moving up a tier); it plays once and never loops.

### Filters and Form Controls

- Group filters inside a clearly bounded panel rather than letting controls float on the page.
- Labels and current values must remain legible without relying on placeholder text.
- Disabled controls need a visible disabled treatment while preserving readable labels.
- Selected filters must use more than a pastel fill alone.
- Desktop filters may be dense; on small screens, keep primary filters visible and move secondary filters into a drawer.

### Tags, Badges, and Status

- Tags are compact, rounded, and semantically colored.
- Keep text at 12px or larger where space allows; 10px is the absolute minimum.
- Ownership, rarity, and status must include text or iconography, not color alone.
- Use consistent tag order across repeated cards: category, rarity, ownership/status, then attributes.

### Charts and Statistics

- Group related metrics into a shared panel with consistent inner cards.
- Use tabular numerals and concise labels.
- Axis and legend text must remain readable at the intended viewport; abbreviate or provide detail views rather than shrinking below 11px.
- Provide a text alternative or accessible summary for chart-only insights.
- Fullscreen and filter controls need visible labels or accessible names.

### Imagery and Icons

- Use official or repository-provided artwork where available.
- Preserve artwork aspect ratios and use intentional crops.
- Use the existing icon library for UI actions; do not substitute emoji or text glyphs.
- **One icon per action:** `Link` copies a link and `CopyRegular` copies text; `ChevronRight` opens a page on this site and `ExternalLinkAlt` another site or a new tab; `Pen` edits, `UserEdit` marks ownership, `SlidersH` customizes; `CommentDots` suggests a correction; `Sync` updates from Whim-Log, `UndoAlt` resets, `RedoAlt` rotates a card; `TrashAlt` deletes; `FileImport` restores from a file.
- **Image export:** always the `Download` icon with `common.export_as_image`. Toolbars use `ImageExportButton`; studios and dialogs use a primary button with the icon and label. The button exports or opens the export dialog, never a menu of unrelated actions. A button or icon on the page that saves a file asks first: wrap it in `DownloadConfirm`. Inside a dialog or drawer the download starts right away, and a button that only opens an export dialog does not ask either. Picture icons mean a preview or a creator, not an export.
- Decorative images use empty alternative text. Informative images use concise, localized alternative text.
- Reuse image request widths across similar slots: 30px for tiny logos, 60/120px for icons, 50px for tiny search portraits, and 100/200px for cards and thumbnails. Large banners use 300/600px. Keep the existing preset aspect ratios and intentional crops.
- Preserve meaningful mobile/desktop steps (for example `60px sm:120px`, `100px sm:200px`, and `300px sm:600px`); consolidate nearby sizes such as 64/72px or 120/128px rather than removing responsive sizing.
- Give preset-based `NuxtImg` uses explicit pixel `sizes` so the 1x/2x candidates have real dimensions. Avoid unprefixed `vw` values, which can generate a zero-width candidate in the current image runtime. CSS controls display size independently of these request-size buckets.

## Responsive Behavior

- Preserve the primary task before secondary controls as space decreases.
- Reflow multi-column panels without horizontal page scrolling.
- Keep control sizing consistent with the existing component styles.
- Catalog density may decrease at small breakpoints, but names, rarity, and ownership status must remain available.
- Test at 200% browser zoom and narrow mobile widths for reflow, clipping, and sticky-header overlap.

## Motion

- Default transitions: 150–300ms.
- Use soft easing for hover, menu, and card movement.
- Give artwork that zooms or moves `will-change: transform`. Without it the browser redraws the image when the motion ends and it visibly jumps. Skip 1–2px lifts on text buttons; they move in steps.
- Reserve longer reveal animations for celebratory or game-like moments.
- Honor `prefers-reduced-motion`; remove shimmer, large transforms, and nonessential reveal motion when enabled.

## Accessibility Requirements

- Aim for WCAG 2.2 AA contrast on body text and essential controls. Accent and rarity text may sit lower to keep the pastel look; see [Text shades](#text-shades).
- Every interactive control needs a visible keyboard focus state.
- Maintain logical heading order and landmark structure.
- Icon-only controls require accessible names.
- Validation, loading, success, and error states must be conveyed programmatically and visually.
- Do not claim accessibility from visual review alone; verify keyboard behavior, focus order, semantics, zoom/reflow, and assistive-technology output.

## Content and Localization

- All user-facing product text uses i18n keys.
- Allow labels and controls to expand for translated text; avoid fixed widths where wrapping or flexible layout is practical.
- Use sentence case for actions and labels. Reserve uppercase for short eyebrow text.
- Prefer specific action copy such as “View global data” over vague labels such as “Continue.”

## Implementation Anchors

- Naive UI theme overrides define global semantic colors and the standard 16px component radius.
- Tailwind utilities provide localized layout, radius, elevation, and responsive behavior.
- Global design foundations belong in `app/assets/styles/global.css` and `app/app.vue`.
- App-shell behavior belongs in `app/layouts/default.vue`.
- Local exceptions are acceptable for game-art cards, charts, and dense catalog controls when they follow the scales in this document.

## Review Checklist

- Typography uses Outfit and only weights 400–700.
- Primary actions and active states use the Action Rose family consistently.
- Light and dark surfaces preserve clear hierarchy and readable borders.
- Radius follows the component hierarchy rather than defaulting everything to pills or 16px.
- Filters have readable labels, values, and disabled states.
- Text over game art retains contrast on every image.
- Chart labels and legends remain readable and have non-color cues.
- Focus, keyboard, reduced-motion, zoom, responsive reflow, and localized expansion have been tested.
