# Sita Ram Diwan Chand — Heritage Edition

A reimagined storefront for **Sita Ram Diwan Chand**, the iconic chole bhature of Old Delhi, serving since **1955**.

An authentic, vintage-heritage experience: aged parchment, letterpress typography, engraved illustrations that draw themselves in ink, a wax seal, a working cart ("Your Thali"), and a menu-first layout.

## Tech
- Pure static site — HTML, CSS, vanilla JavaScript
- [GSAP](https://gsap.com/) + ScrollTrigger and [Lenis](https://lenis.studiofreight.com/) (via CDN) for smooth scroll & scroll-driven animation
- Fonts: Playfair Display, EB Garamond, Marcellus SC, Pinyon Script (Google Fonts)
- No build step, no dependencies to install

## Run locally
Any static server works, e.g.:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open the printed URL.

## Structure
```
index.html      — markup & all sections
css/style.css   — design system, layout, animation styling
js/main.js      — Lenis + GSAP scenes, cart, menu rendering
```

© 1955–2026 Sita Ram Diwan Chand.
