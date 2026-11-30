# The Lolo Cafe: concept website

A concept site for [The Lolo Cafe](https://www.instagram.com/the.lolocafe/), the 2D café on College Road, Nashik. The real room is white, with every surface outlined in black ink. The site works the same way: everything is ink on paper, and the food gets the colour.

This is not the café's official website.

## What's in it

| Section | What it does |
| --- | --- |
| **Walk in** | Scroll from the street, through the curtains and into a 3D café that draws itself as you move. It's modelled from photos of the real room. The portrait, urn and pillar ornaments are traced from the café's own murals. |
| **Colour it in** | Real food photos with the background turned into an ink drawing. Brush over it to bring the photo back. |
| **Half pizza, half coffee** | The café's logo as a 3D object you can spin. |
| **Menu** | A spiral-bound book with page turns. On phones it's a notepad that flips up. |
| **Games** | Noughts and crosses on a copy of the café's printed table. |
| **The room** | Photos in arched frames that can be inked over. |
| **Reviews, bakery, visit** | What Google reviews mention most, Fresh-Up Bakery next door, live opening status in Nashik time, and a sketch map. |

It's built with Vite, three.js, GSAP and Lenis. There's no backend, and no API keys are needed.

## Run it

```bash
npm install
npm run dev
```

## Deploy

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Keep the detected settings (Vite, `npm run build`, `dist`) and deploy.

## Change the content

Dishes, menu items, prices, hours, links and review counts are in [`src/data/site.js`](src/data/site.js). The address and section text are in [`index.html`](index.html).

## Before the café uses it

- **Photos:** replace them with originals from the café, or get permission. They currently come from its Zomato and Google listings. Some were taken by customers, including Pranavrs7 (the mint and lemon cooler).
- **Prices:** these come from Zomato's delivery menu (checked December 2026). An older printed menu on Zomato shows lower prices, so ask for the current in-store menu.
- **Dish names:** the pizza, cooler, shake and iced coffee were identified from photos. Ask the café to confirm them.
- **"All vegetarian":** this comes from the Zomato listing. Confirm it, including for the bakery items.
- **Logo:** this is redrawn from the café's profile picture. Ask for the original file.
- **Search engines:** the site is hidden from Google. To change that, delete the `robots` line in `index.html`.
- **Footer:** remove the concept note.

## Accessibility and fallbacks

- If a visitor's device asks for reduced motion, the animations are turned off.
- If 3D isn't available, the opening becomes a photo of the café.
- The menu, game and photo frames work with a keyboard. Colouring has a "Colour it all" button.

## Fonts

Caprasimo, Shantell Sans and Kalam are all under the SIL Open Font License and are hosted with the site.
