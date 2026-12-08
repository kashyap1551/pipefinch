# Pipefinch's own look: "Signal"

Chosen by the owner on 2026-12-08. Each product now has its own design. This one replaces the shared "new direction" recipe for Pipefinch; `docs/design/new-direction/` is superseded here. The words, names and numbers in the mockups are sample content.

- `pipefinch-site-own.html`: the website
- `pipefinch-app-own-light.html` and `-dark.html`: the app

Each has a `.png` beside it. Open the `.html` files to see the motion.

## The idea

Finding people. A rich navy hero radiates rings outward, like a signal reaching people. The leads sit on those rings, and the page then opens into a light, airy body.

## Website

- **Hero:** a deep navy gradient (`#12286b`, `#0a1a48`, `#071131`) with a blue glow in the middle.
  - Thin concentric rings around the centre, some of them dotted. They pulse very slowly.
  - Glowing dots on the rings, and two glass chips with a person, their role and a Strong or Medium tag. The chips float gently.
- **Headline:** Inter 600, about 70/78 px, white. Three small round avatars with initials sit inside the line ("Find the people ● ● ● who will buy from you"). Use initials, not photos.
- **Buttons:**
  - Primary: a white pill with navy text.
  - Secondary: an outlined glass pill.
- **The app** sits in a laptop: a dark top bezel and a light base. It rises from the navy hero into the light body below, overlapping both.
- **Body:** light (`#f4f7ff`).
  - The three steps sit on a timeline: circles joined by a thin blue line. It is a real sequence, so the numbers are right.
  - The lead cards have avatars, the reason each fits, and Strong, Medium or Low tags. They carry soft blue shadows and lift on hover.
- **A navy band** with faint rings holds the three facts. The last call to action uses a blue pill.

## App

- **Sidebar:** a solid navy gradient with white text. The current page is highlighted in white at 14%.
- **Canvas:** a pale blue-grey. Cards are white with blue-tinted shadows, and they lift on hover.
- **Top number card:** a blue gradient with faint rings in one corner and white text.
- **Shape:** buttons, the search field and icon buttons are pills.
- **Dark:** a navy canvas, with cards in `#0c1430`.

## Rules that do not change

- **Contrast:** text meets WCAG AA, measured on every ground it can sit on. White on the blue card is measured at its lightest point.
- **Motion:** all motion stops under `prefers-reduced-motion`.
- **Numbers:** every number comes from code. Nothing is added to fill a mockup.
- **Layout:** PF-9's rule and the five-leads rule still hold.
