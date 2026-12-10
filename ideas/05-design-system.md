# 05 Design system

Goal: **warm, emotional, soothing, modern dental style.** It must not look like a generic AI tool (explicitly *not* Claude-like). Isa is a calm colleague, not a robot.

## Name and logo

- Name: **Isa** (confirmed). Written as "isa" in the logo, lowercase.
- Logo idea: the word "isa" in Nunito ExtraBold; the dot of the **i** is a small **apricot drop / tooth shape**; a soft **wave** underneath referencing the Isar river (Munich).
- [OPEN] Final logo by a designer. Prototype has an SVG placeholder.

## Colour palette

| Token | Hex | Use |
|---|---|---|
| teal | `#2F8F8B` | Primary brand, Isa's avatar, links, active states |
| deep | `#1E3D45` | Text (ink), sidebar background |
| apricot | `#F4A988` | Warm accent, logo dot, birthday / celebration, highlights |
| mint | `#9FDCC8` | Positive state, changes in plans, "done" |
| porcelain | `#F6FAF9` | App background |
| aqua mist | `#E8F3F1` | Panels, subtle surfaces |
| coral | `#E06C6C` | Warnings, sick, mismatch, declined (prototype uses `#D95F5F` for better contrast) |

Supporting tokens used in the prototype (light / dark):

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F6FAF9` | `#0D1E23` |
| `--surf` | `#FFFFFF` | `#14303A` |
| `--ink` | `#1E3D45` | `#E4F1EF` |
| `--soft` (secondary text) | `#587479` | `#9DBBBE` |
| `--line` | `#D6E8E5` | `#25474F` |
| `--btn` (button fill, AA contrast) | `#287F7B` | `#3E9E98` |
| `--teal` | `#2F8F8B` | `#55B5AF` |
| `--mint` / `--mintbg` | `#9FDCC8` / `#DDF3EB` | `#3F8F78` / `#1D4A41` |
| `--apri` / `--apribg` | `#F4A988` / `#FDEBE2` | `#E8946F` / `#4A3128` |
| `--coral` / `--coralbg` | `#D95F5F` / `#FBE6E6` | `#F08A8A` / `#4A2629` |
| `--me` (own chat bubble) | `#D9F1EA` | `#1F4C45` |

Dark mode is supported in the prototype via `light-dark()`.

## Typography

- **Nunito** (600, 700, 800): headings, logo, names. Rounded and friendly.
- **Inter** (400, 500, 600): body text, tables, UI.

## Shape and layout

- Generous rounding: 8–14 px for buttons and inputs, 18–28 px for cards and panels. Pill-shaped chips and status badges.
- Left sidebar navigation (deep background) with logo, practice name, nav items with badges.
- Responsive breakpoints in prototype: 1000 px (narrower layout), 760 px (mobile: chat list and conversation become separate screens, logo hidden).
- Respect `prefers-reduced-motion`.

## Components (from prototype)

Chat list item with avatar, last message, time and unread badge · chat bubbles (own = mint `--me`, Isa = white with teal accent) · typing indicator · **approval card** (title + status pill, bullet lines, total, note, buttons) · status pills (ok / wait / no) · KPI tiles with meter · week grid cells (normal / changed in mint / sick in coral / off muted) · rule card with category, toggle switch and lock · stock meter · call-back checklist · live call transcript panel (dark) · toast · "About" dialog.

## Avatars

Each team member has a colour and initial. Isa's avatar is the logo mark on teal, with a gentle "listening" pulse when it is on a call.

## Tone of voice

- Short, warm, concrete. First names. Light emoji only where a human would use one (🌿, 🤫, ❤️), never in serious or patient contexts.
- Always says what it did and why ("Stock says 0 rolls, reorder level 12").
- Caring with people ("Oh no, get well soon Lena"), calm under stress ("No stress, drive safely").
- On the phone it introduces itself as the practice's **digital assistant**.

## Accessibility

Target WCAG 2.1 AA: text and button contrast (hence `#287F7B` for button fills), keyboard navigation, visible focus, ARIA labels on icon buttons, live regions for toasts and the call transcript.
