# Treya site: design spec

Treya follows the page structure, section order, layout, motion and colour feel of the reference hair care site, with all of its own words, images and logo. No text, claims, reviews, logos, photos or videos were copied from the reference site, and nothing is loaded from its servers.

## Stack

- Next.js 16 (App Router) exported as a static site (`npm run build` writes `out/`).
- Plain CSS in `app/globals.css`. All colours, radii and shadows are CSS variables at the top of that file.
- Font: Nunito Sans (Google Fonts, served by Next).
- No backend. The cart is saved in the visitor's own browser. The hair test keeps answers in memory only. No payments.

## Design tokens

| Token | Value | Used for |
| --- | --- | --- |
| `--charcoal` | #3d3d3d | Header on scroll, dark buttons, footer |
| `--lime` / `--lime-border` | #c2d84f / #93ad35 | Main call to action |
| `--olive` | #73812a | Section eyebrows |
| `--cream` | #fbf6e6 | Cause cards, results panel, ingredients band |
| `--green-1` / `--green-2` | #2b5a41 / #4d8566 | Research band, hair science card |
| `--grey-card` | #f4f4f4 | Step, product and money back cards |
| `--yellow-track` | #f2e7b2 | Male and female switch on the results panel |
| Radii | 32 / 24 / 16 / 10 px | Hero, large cards, cards, buttons |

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

All site images are in `public/images/` as WebP, made from Su's image pack and logo. Names say what they show (`hero-wellness`, `cause-scalp`, `stage-3`, `product-shampoo`, `story-1-before` and so on). To swap one, keep the same file name.

The before and after pictures and stage pictures are illustrative AI images, and the site labels them that way.

## Placeholders to replace before launch

Shown with a yellow "Sample" tag on the site (switch tags off in `lib/site.js` once real content is in):

- Hero numbers, research numbers, ingredient count.
- Customer stories, reviews and the three hero stats are demo content with names and numbers made up for now, and each keeps a "Sample" badge. Before launch, use only real customers' words, with their consent, and real figures.
- Prices are demo prices (MRP and selling price) for six products and two kits, along with product names, sizes and descriptions in `lib/data.js`.
- Phone, email, WhatsApp link, app store links, social links, company name and address in `lib/site.js`.
- Money back, privacy, terms and return policy wording in `lib/pages.js`.
- Payments and order handling (not built).
