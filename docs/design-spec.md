# Treya site: design spec

Treya follows the page structure, section order, layout, motion and colour feel of the reference hair care site, with all of its own words, images and logo. No text, claims, reviews, logos, photos or videos were copied from the reference site, and nothing is loaded from its servers.

## Stack

- Next.js 16 (App Router) exported as a static site (`npm run build` writes `out/`).
- Plain CSS in `app/globals.css`. All colours, radii and shadows are CSS variables at the top of that file.
- Font: Nunito Sans (Google Fonts, served by Next).
- No backend. The cart is saved in the visitor's own browser. The hair test keeps answers in memory only. No payments.

## Design tokens

All colours, fonts and radii live at the top of `app/globals.css`. Change them there to restyle the whole site.

| Token | Value | Used for |
| --- | --- | --- |
| `--ivory` | #FFFAEE | Page background, header |
| `--sand` / `--sand-2` | #F5EDDA / #ECE2C6 | Soft panels: questions card, results, ingredients band |
| `--forest` | #15400B | Main buttons, research band, footer |
| `--leaf` / `--leaf-text` | #5F9415 / #4A760F | Accents; `--leaf-text` is the version dark enough for small text |
| `--gold` / `--gold-text` | #C59824 / #7A5E0E | Decorative gold (seal, cart badge); `--gold-text` for small gold text |
| `--ink` / `--text` / `--muted` | #182B1C / #3A4A3D / #5F7060 | Headings, body text, small print |
| Fonts | Fraunces (headings), Manrope (body) | Loaded with next/font |
| Radii | 28 / 22 / 16 / 12 px | Hero, large cards, cards, small parts |

Every text colour passes WCAG AA contrast on its background. Plain gold and leaf are too light for small text, so use the `-text` versions there.

### Phone layout rules

- Carousel slides take their width from `--sw` on the carousel (classes `c-stories`, `c-products` and so on), never from their own content, so a long word can never push the page wider than the screen.
- Grids use `minmax(0, 1fr)` columns and `min-width: 0` children for the same reason.
- `body { overflow-x: clip }` is a last safety net; it keeps the sticky header working.
- Touch targets are at least 44 px.

## Homepage, top to bottom

1. App banner (dismissible for the visit).
2. Header: see-through over the hero, turns solid charcoal and sticks once you scroll. Hair test pill, My Orders, WhatsApp, cart, menu.
3. Hero: rounded charcoal card, photo on the right, outlined label, big headline, lime button, three stat tiles sitting in a notch under the card.
4. Customer stories carousel (photo with Month 1 and Month 6 thumbnails, dark quote box with lime bar).
5. Root causes carousel on white, with rounded bottom corners over the green band.
6. Research band (dark green, pills, before and after cards with round avatar).
7. "Have questions?" card with WhatsApp button and coach photo.
8. Our approach carousel (kit, diet, coach).
9. Honest expectations: stage pictures for men and women with green ticks.
10. Results timeline with a Male and Female switch, month by month.
11. How to get started: three step cards, then a lime button.
12. Hair science card with a softly glowing follicle drawing.
13. Ingredients carousel on cream, ending with an "Explore all" card.
14. Money back promise card with seal.
15. Reviews carousel with Google mark.
16. Hair essentials product carousel.
17. Footer: phone, link columns, app block, company line, socials, large faded wordmark.

Mobile: a lime "Take the hair test" bar slides up from the bottom once you scroll.

## Motion

- Carousels move only when the visitor swipes, scrolls sideways, uses the arrow keys or presses the arrows. They never move by themselves. Arrows fade out at either end, and pill shaped dots show where you are.
- Sections and cards fade up as they come into view.
- Header colour change, drawer slides, accordion open and close, product image zoom on hover, follicle glow.
- If the visitor's device asks for reduced motion, all of this is switched off and content simply shows.

## Other pages

- `/products/<slug>/`: gallery with thumbnails, title, subtitle, price, Add to Cart, then Benefits, How it works and FAQ accordions, reviews and related products.
- `/collections/all-products/`: product grid.
- `/blogs/all/` and `/blogs/all/<slug>/`: blog list and article.
- `/pages/faq/`: sage green banner, tabs (Product, Company, Order, Shipping) with accordions, "Have more questions?" card.
- `/pages/about-us/`, `/pages/money-back-policy/`, `/pages/privacy-policy/`, `/pages/terms-of-service/`, `/pages/return-policy/`.
- `/hair-test/`: ten question test with progress bar and a suggested routine at the end.
- `/cart/`: cart with quantities. Checkout is switched off.

## Images

All site images are in `public/images/` as WebP, made from Su's image pack and logo. Names say what they show (`hero-wellness`, `cause-scalp`, `stage-3`, `product-shampoo`, `story-1-before` and so on). To swap one, keep the same file name. Logos: `treya-logo-mark` (header, menu and admin, clear background), `treya-logo-mark-dark` (header and menu in dark mode, light lettering), `treya-logo-light` (footer, and the About page in dark mode, light lettering), `treya-logo` (About page, clear background), `treya-logo-full` (full lockup). Browser icons are `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` and the `public/icon-*.png` files listed in `app/manifest.js`. The social preview is `public/og-image.jpg`. Each product has a `-detail` close-up used in its gallery. There is no app yet, so no app images or store badges are used.

Before-and-after pictures feature models. Hair changes vary by person.

## Placeholders to replace before launch

Shown with a yellow "Sample" tag on the site (switch tags off in `lib/site.js` once real content is in):

- Hero numbers.
- Customer stories, reviews and the three hero stats are demo content with names and numbers made up for now, and each keeps a "Sample" badge. Before launch, use only real customers' words, with their consent, and real figures.
- Prices are demo prices (MRP and selling price) for six products and two kits, along with product names, sizes and descriptions in `lib/data.js`.
- Phone, WhatsApp link and social links in `lib/site.js`. Each stays hidden on the site until it is filled in. Contact email is info@treya.store. Confirm the company name and address.
- Money back, privacy, terms and return policy wording in `lib/pages.js`.
- Payments and order handling (not built).
