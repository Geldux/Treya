import { STATE_NAMES, GSTIN, stateCode } from '../india';
import { RATE_OPTIONS, GST_RATES } from '../tax';

// What can be edited in each part of the site, and how. The admin forms are drawn from
// these lists, and every save is checked against them on the server, so a value can never
// be of the wrong kind, too long, or a link to somewhere unsafe.

export const ICONS = ['leaf', 'star', 'heart', 'people', 'layers', 'calendar', 'test', 'refund', 'science', 'stories', 'blog', 'combo', 'bag', 'shield', 'mail', 'phone', 'help', 'check', 'sparkle', 'cart', 'whatsapp'];
export const BAR_STYLES = [['forest', 'Dark green'], ['leaf', 'Leaf green'], ['gold', 'Gold'], ['ivory', 'Cream'], ['ink', 'Almost black']];

const t = (key, label, o = {}) => ({ key, label, type: 'text', max: 160, ...o });
const ta = (key, label, o = {}) => ({ key, label, type: 'textarea', max: 1200, ...o });
const img = (key, label = 'Photo', o = {}) => ({ key, label, type: 'image', ...o });
const btn = (key, label = 'Button') => ({ key, label, type: 'button' });
const link = (key, label = 'Link') => ({ key, label, type: 'link' });
const tog = (key, label, o = {}) => ({ key, label, type: 'toggle', ...o });
const list = (key, label, fields, o = {}) => ({ key, label, type: 'list', fields, max: 40, ...o });
const icon = (key = 'icon', label = 'Icon') => ({ key, label, type: 'select', options: ICONS.map((i) => [i, i]) });

const head = [t('eyebrow', 'Small label above the heading', { max: 60 }), t('title', 'Heading', { max: 140 })];

// ---- homepage sections ----
export const SECTION_TYPES = {
  hero: { name: 'Top banner (hero)', fields: [t('label', 'Small label', { max: 60 }), t('title', 'Main heading', { max: 140 }), ta('text', 'Text under heading', { max: 300 }), btn('button'), img('image', 'Photo on computers'), img('imageMobile', 'Photo on phones'), t('footnote', 'Small note on the photo', { max: 60 }),
    list('stats', 'Number tiles', [t('value', 'Number', { max: 12 }), t('label', 'Label', { max: 40 }), icon(), tog('sample', 'Hide until verified')], { itemTitle: 'label', max: 4 })] },
  stories: { name: 'Customer stories', fields: [...head, tog('sample', 'Hide until verified'), t('note', 'Small note under the stories'),
    list('items', 'Stories', [img('before', 'Before photo'), img('after', 'After photo'), ta('quote', 'Quote', { max: 300 }), t('name', 'Name and age', { max: 40 })], { itemTitle: 'name' })] },
  causes: { name: 'Why hair falls', fields: [...head, ta('text', 'Text', { max: 300 }), list('items', 'Cards', [t('title', 'Title', { max: 60 }), ta('text', 'Text', { max: 200 }), img('image')], { itemTitle: 'title' })] },
  research: { name: 'Research band', fields: [...head, ta('text', 'Text', { max: 400 }), list('pills', 'Small pills', [icon(), t('text', 'Text', { max: 40 })], { itemTitle: 'text', max: 6 }), btn('link', 'Link'), t('note', 'Note under photos'),
    list('pairs', 'Before and after photos', [img('before', 'Before photo'), img('after', 'After photo')], { max: 10 })] },
  ask: { name: 'Questions card', fields: [...head, ta('text', 'Text', { max: 300 }), img('image')], note: 'The email button uses the email from Brand and contact.' },
  approach: { name: 'Our approach', fields: [...head, list('items', 'Cards', [t('title', 'Title', { max: 60 }), ta('text', 'Text', { max: 240 }), img('image')], { itemTitle: 'title' })] },
  stages: { name: 'Hair stages', fields: [...head, ta('text', 'Text', { max: 300 }), list('men', 'Men', [t('label', 'Label', { max: 30 }), img('image')], { itemTitle: 'label', max: 8 }), list('women', 'Women', [t('label', 'Label', { max: 30 }), img('image')], { itemTitle: 'label', max: 8 })] },
  timeline: { name: 'Month by month', fields: [...head, list('men', 'Men', [t('title', 'Title', { max: 30 }), ta('text', 'Text', { max: 200 })], { itemTitle: 'title', max: 12 }), list('women', 'Women', [t('title', 'Title', { max: 30 }), ta('text', 'Text', { max: 200 })], { itemTitle: 'title', max: 12 }), t('note', 'Small note', { max: 200 })] },
  steps: { name: 'How to get started', fields: [...head, list('items', 'Steps', [t('step', 'Step label', { max: 20 }), t('title', 'Title', { max: 60 }), ta('text', 'Text', { max: 240 }), img('image')], { itemTitle: 'title', max: 8 }), btn('button')] },
  science: { name: 'Hair science', fields: [...head, ta('text', 'Text', { max: 600 }), btn('link', 'Link')] },
  ingredients: { name: 'Ingredients', fields: [...head, list('items', 'Ingredients', [t('name', 'Name', { max: 40 }), ta('text', 'Text', { max: 200 }), img('image')], { itemTitle: 'name' }), t('moreTitle', 'Last card heading', { max: 40 }), t('moreText', 'Last card text', { max: 80 }), btn('moreButton', 'Last card button')] },
  promise: { name: 'Money back promise', fields: [...head, ta('text', 'Text', { max: 400 }), btn('button')] },
  reviews: { name: 'Reviews', fields: [t('title', 'Heading', { max: 80 })], note: 'The reviews themselves are edited under Reviews.' },
  products: { name: 'Products row', fields: [...head, btn('button')], note: 'Shows every live product in the order set under Products.' },
  textImage: { name: 'Text and photo block', addable: true, fields: [...head, ta('text', 'Text', { max: 1200 }), img('image'), tog('imageLeft', 'Photo on the left'), btn('button')] },
  banner: { name: 'Coloured banner', addable: true, fields: [t('eyebrow', 'Small label', { max: 60 }), t('title', 'Heading', { max: 140 }), ta('text', 'Text', { max: 400 }), { key: 'style', label: 'Colour', type: 'select', options: BAR_STYLES }, btn('button')] },
};

// ---- content documents ----
export const DOCS = {
  announcement: {
    title: 'Promo line at the top',
    help: 'A short line shown above the header on every page. Switch a message on or off, and set dates to run it only for an offer. Changes go live as soon as you save.',
    live: true,
    fields: [
      list('messages', 'Messages', [
        tog('on', 'Show this message'),
        t('text', 'Message', { max: 140, placeholder: 'Free delivery on orders above ₹ 999' }),
        t('linkLabel', 'Link text (optional)', { max: 30, placeholder: 'Shop now' }),
        link('link', 'Link goes to (optional)'),
        { key: 'style', label: 'Colour', type: 'select', options: BAR_STYLES },
        { key: 'startsAt', label: 'Start showing (optional)', type: 'datetime' },
        { key: 'endsAt', label: 'Stop showing (optional)', type: 'datetime' },
      ], { itemTitle: 'text', max: 6, addLabel: 'Add a message' }),
      tog('dismissible', 'Visitors can close it'),
      tog('scroll', 'Show all messages in one moving line (instead of one at a time)'),
    ],
  },
  settings: {
    title: 'Brand and contact',
    help: 'Name, logo, contact details, social links and the text search engines show.',
    fields: [
      t('brandName', 'Brand name', { max: 40 }), t('tagline', 'Tagline', { max: 80 }),
      img('logo', 'Logo in the header'), img('logoDark', 'Header logo for dark mode (optional, light lettering; the Treya logo has one built in)'), img('logoFooter', 'Logo in the footer (light lettering, on the green footer)'),
      { key: 'email', label: 'Email', type: 'email' },
      t('phone', 'Phone (leave empty to hide)', { max: 24, placeholder: '+91 98765 43210' }),
      t('whatsapp', 'WhatsApp number with country code (leave empty to hide)', { max: 20, placeholder: '919876543210' }),
      link('instagram', 'Instagram page'), link('youtube', 'YouTube channel'), link('facebook', 'Facebook page'), link('linkedin', 'LinkedIn page'), link('x', 'X (Twitter) page'),
      t('company', 'Company name and address (footer)', { max: 200 }),
      ta('footerAbout', 'Short text in the footer', { max: 300 }),
      ta('disclaimer', 'Small print in the footer', { max: 500 }),
      tog('showSampleBadges', 'Hide placeholder numbers and reviews until verified'),
      t('seoTitle', 'Site title for Google', { max: 70 }), ta('seoDescription', 'Site description for Google', { max: 170 }),
      t('addToCartLabel', 'Add to cart button text', { max: 30 }),
      t('checkoutLabel', 'Checkout button text', { max: 40 }),
      ta('paymentNote', 'Note under cart buttons', { max: 200 }),
    ],
  },
  home: {
    title: 'Homepage',
    help: 'Every block on the homepage. Open one to edit it, move blocks up or down, hide a block, or add a new one.',
    fields: [{ key: 'sections', label: 'Blocks', type: 'sections' }],
  },
  payments: {
    title: 'Payments and delivery',
    help: 'Online payments with Razorpay, delivery charges, WhatsApp orders and the thank you message. Changes go live as soon as you save. Only owners can change this section.',
    live: true,
    ownerOnly: true,
    fields: [
      tog('onlinePayments', 'Take online payments with Razorpay (UPI, cards, net banking, wallets)'),
      t('payButtonLabel', 'Pay button text', { max: 30, placeholder: 'Pay securely' }),
      t('buyNowLabel', 'Buy now button text on product pages', { max: 30, placeholder: 'Buy now' }),
      { key: 'shippingFee', label: 'Delivery charge per order (₹, 0 for free delivery)', type: 'number', min: 0, max: 10000 },
      { key: 'freeShippingAbove', label: 'Free delivery when the order is at least (₹, empty for never)', type: 'number', min: 0, max: 1000000 },
      { key: 'minOrder', label: 'Smallest order that can be paid (₹, optional)', type: 'number', min: 0, max: 1000000 },
      ta('checkoutNote', 'Short note on the checkout page (optional)', { max: 300, placeholder: 'Orders are packed and shipped within 2 working days.' }),
      t('successTitle', 'Heading after a successful payment', { max: 80 }),
      ta('successText', 'Message after a successful payment', { max: 400 }),
      tog('whatsappOrders', 'Also take orders on WhatsApp: the cart sends the order to the WhatsApp number in Brand and contact'),
      t('whatsappOrderLabel', 'WhatsApp order button text', { max: 40, placeholder: 'Order on WhatsApp' }),
      { key: 'returnDays', label: 'Days a customer has to return a product (empty if you do not take returns; each product can change this)', type: 'number', min: 1, max: 90 },
      tog('cod', 'Take cash on delivery orders (the customer pays the courier when the parcel arrives)'),
      { key: 'codMaxOrder', label: 'Largest order allowed on cash on delivery (₹, empty for no limit)', type: 'number', min: 0, max: 1000000 },
      ta('codSuccessText', 'Message after a cash on delivery order', { max: 400 }),
      { key: 'prepaidDiscount', label: 'Extra discount for paying online (%, 0 for none, at most 50)', type: 'number', min: 0, max: 50 },
      tog('showDelivery', 'Show the expected delivery date on product pages'),
      { key: 'dispatchDays', label: 'Working days to pack and send an order (0 means the same day)', type: 'number', min: 0, max: 15 },
      { key: 'dispatchCutoff', label: 'Orders placed before this hour are sent that day (0 to 23, India time; empty to hide the timer)', type: 'number', min: 0, max: 23 },
      { key: 'deliveryMinDays', label: 'Courier days to deliver, fastest', type: 'number', min: 1, max: 30 },
      { key: 'deliveryMaxDays', label: 'Courier days to deliver, slowest', type: 'number', min: 1, max: 30 },
    ],
  },
  tax: {
    title: 'GST and invoices',
    help: 'Your GST details and how tax is worked out. Every paid order gets an invoice with these details, numbered in order for each financial year. Only owners can change this section.',
    live: true,
    ownerOnly: true,
    fields: [
      tog('enabled', 'My business is registered for GST (show GST on prices and invoices)'),
      t('legalName', 'Business name as on your GST registration', { max: 120 }),
      t('gstin', 'GSTIN (15 characters)', { max: 15, placeholder: '07ABCDE1234F1Z5' }),
      ta('address', 'Registered business address', { max: 300 }),
      { key: 'state', label: 'State of your business', type: 'select', options: [['', 'Choose'], ...STATE_NAMES.map((n) => [n, n])] },
      tog('pricesIncludeTax', 'My product prices already include GST'),
      { key: 'defaultRate', label: 'GST rate for products (each product can use its own rate)', type: 'select', options: GST_RATES.map((r) => [r, `${r}%`]) },
      { key: 'shippingRate', label: 'GST rate on the delivery charge', type: 'select', options: GST_RATES.map((r) => [r, `${r}%`]) },
      t('invoicePrefix', 'Invoice number starts with (up to 4 letters or numbers)', { max: 4, placeholder: 'TRY' }),
      ta('invoiceNote', 'Note at the bottom of every invoice (optional)', { max: 300, placeholder: 'Thank you for shopping with us.' }),
    ],
    validate: (v) => {
      const errors = [];
      if (v.gstin && !GSTIN.test(v.gstin)) errors.push('GSTIN does not look right. It has 15 characters, like 07ABCDE1234F1Z5.');
      if (v.enabled && !v.gstin) errors.push('Add your GSTIN, or switch off GST.');
      if (v.enabled && !v.state) errors.push('Choose the state of your business, so GST is split correctly.');
      if (v.enabled && !v.legalName) errors.push('Add your business name as on your GST registration.');
      if (v.gstin && v.state && GSTIN.test(v.gstin) && v.gstin.slice(0, 2) !== stateCode(v.state)) errors.push(`Your GSTIN starts with ${v.gstin.slice(0, 2)}, but ${v.state} uses ${stateCode(v.state)}. Check the state.`);
      return errors;
    },
    clean: (v) => ({ ...v, gstin: String(v.gstin || '').toUpperCase().replace(/\s/g, ''), invoicePrefix: String(v.invoicePrefix || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) }),
  },
  navigation: {
    title: 'Header, menu and footer',
    help: 'Links across the top, the phone menu, the floating button and the footer columns.',
    fields: [
      list('headerLinks', 'Header links (computer)', [t('label', 'Text', { max: 30 }), link('link')], { itemTitle: 'label', max: 7 }),
      btn('headerButton', 'Header button'),
      { key: 'stickyButton', label: 'Floating button on phones', type: 'group', fields: [tog('show', 'Show it'), t('label', 'Text', { max: 30 }), link('link')] },
      list('menu', 'Menu items', [t('label', 'Text', { max: 40 }), icon(), link('link', 'Link (leave empty if it has sub links)'), list('children', 'Sub links', [t('label', 'Text', { max: 40 }), link('link')], { itemTitle: 'label', max: 12 })], { itemTitle: 'label', max: 20 }),
      tog('menuShowProducts', 'Show “All Products” list in the menu'),
      btn('menuButton', 'Menu button'),
      list('footerColumns', 'Footer columns', [t('title', 'Column heading', { max: 30 }), list('links', 'Links', [t('label', 'Text', { max: 40 }), link('link')], { itemTitle: 'label', max: 10 })], { itemTitle: 'title', max: 4 }),
    ],
  },
  reviews: {
    title: 'Reviews',
    help: 'Shown on the homepage and on product pages. Only add real reviews before the site goes live.',
    fields: [tog('sample', 'Hide until verified'), list('items', 'Reviews', [t('name', 'Name', { max: 40 }), ta('text', 'Review', { max: 400 }), { key: 'rating', label: 'Stars (1 to 5)', type: 'number', min: 1, max: 5 }], { itemTitle: 'name', max: 30 })],
  },
  productPage: {
    title: 'Product pages and shop',
    help: 'Parts that appear on every product page, and the shop page heading.',
    fields: [
      t('shopTitle', 'Shop page heading', { max: 60 }), ta('shopText', 'Shop page text', { max: 200 }),
      t('badge', 'Badge under the product name', { max: 60 }), t('taxNote', 'Note next to the price', { max: 40 }),
      list('perks', 'Small perks', [icon(), t('text', 'Text', { max: 30 })], { itemTitle: 'text', max: 4 }),
      list('faqs', 'Questions', [t('q', 'Question', { max: 160 }), ta('a', 'Answer', { max: 800 })], { itemTitle: 'q' }),
      t('reviewsTitle', 'Reviews heading', { max: 60 }), t('relatedTitle', 'More products heading', { max: 60 }),
    ],
  },
  faq: {
    title: 'FAQ page',
    help: 'Questions and answers, grouped into tabs.',
    fields: [
      t('title', 'Heading', { max: 80 }), ta('text', 'Text', { max: 300 }), btn('button'),
      list('tabs', 'Tabs', [t('name', 'Tab name', { max: 30 }), list('items', 'Questions', [t('q', 'Question', { max: 160 }), ta('a', 'Answer', { max: 1200 })], { itemTitle: 'q', max: 40 })], { itemTitle: 'name', max: 8 }),
      t('askTitle', 'Bottom card heading', { max: 80 }), ta('askText', 'Bottom card text', { max: 300 }),
    ],
  },
  pages: {
    title: 'Info and policy pages',
    help: 'Our story, privacy, terms, returns and any page you add. Each page lives at /pages/its-web-name/. Keep a blank line between paragraphs.',
    fields: [list('list', 'Pages', [
      { key: 'slug', label: 'Web name (letters, numbers and dashes)', type: 'slug' },
      t('title', 'Title', { max: 100 }), ta('intro', 'Opening text', { max: 1500 }),
      tog('isDraft', 'Keep page unpublished'), tog('showLogo', 'Show the logo'),
      list('sections', 'Sections', [t('heading', 'Heading', { max: 120 }), ta('text', 'Text', { max: 6000, rows: 8 })], { itemTitle: 'heading', max: 30 }),
      btn('button'),
    ], { itemTitle: 'title', max: 30, addLabel: 'Add a page' })],
  },
  blog: {
    title: 'Blog',
    help: 'Articles at /blogs/all/. Keep a blank line between paragraphs.',
    fields: [
      t('title', 'Blog heading', { max: 80 }), ta('intro', 'Blog intro', { max: 300 }),
      list('posts', 'Articles', [
        { key: 'slug', label: 'Web name (letters, numbers and dashes)', type: 'slug' },
        t('title', 'Title', { max: 140 }), { key: 'date', label: 'Date', type: 'date' }, t('readTime', 'Reading time', { max: 20, placeholder: '4 min read' }),
        img('image'), ta('excerpt', 'Short summary', { max: 300 }), ta('body', 'Article text', { max: 20000, rows: 12 }),
      ], { itemTitle: 'title', max: 100, addLabel: 'Add an article' }),
      t('ctaTitle', 'Card at the end of articles: heading', { max: 100 }), ta('ctaText', 'Card text', { max: 200 }), btn('ctaButton', 'Card button'),
    ],
  },
  hairTest: {
    title: 'Hair test',
    help: 'Questions, answers and which products each answer suggests.',
    fields: [
      t('introTitle', 'Start screen heading', { max: 80 }), ta('introText', 'Start screen text', { max: 300 }), ta('introNote', 'Start screen small note', { max: 200 }),
      t('resultTitle', 'Result heading', { max: 80 }), ta('resultText', 'Result text', { max: 300 }), ta('resultNote', 'Result small note', { max: 300 }),
      { key: 'alwaysSuggest', label: 'Always suggest these products', type: 'products' },
      list('questions', 'Questions', [
        { key: 'id', label: 'Short name (keep “gender” for the men or women question)', type: 'slug' },
        t('q', 'Question', { max: 140 }),
        { key: 'type', label: 'Answer style', type: 'select', options: [['single', 'Text buttons'], ['image', 'Picture buttons']] },
        list('options', 'Answers', [t('label', 'Answer', { max: 60 }), img('image', 'Picture (for picture buttons)'), { key: 'suggest', label: 'Suggest these products', type: 'products' }], { itemTitle: 'label', max: 10 }),
        list('optionsFemale', 'Different answers for women (optional)', [t('label', 'Answer', { max: 60 }), img('image', 'Picture'), { key: 'suggest', label: 'Suggest these products', type: 'products' }], { itemTitle: 'label', max: 10 }),
      ], { itemTitle: 'q', max: 20 }),
    ],
  },
};

export const DOC_ORDER = ['announcement', 'home', 'settings', 'payments', 'tax', 'navigation', 'productPage', 'reviews', 'faq', 'pages', 'blog', 'hairTest'];

// ---- products and offers ----
export const PRODUCT_FIELDS = [
  t('name', 'Product name', { max: 120, required: true }),
  t('short', 'Short name (cart and menu)', { max: 50 }),
  { key: 'slug', label: 'Web name (letters, numbers and dashes)', type: 'slug', required: true },
  ta('subtitle', 'One line description', { max: 300 }),
  t('size', 'Pack size', { max: 40, placeholder: '100 ml' }),
  { key: 'price', label: 'Selling price (₹)', type: 'number', min: 0, max: 1000000, required: true },
  { key: 'mrp', label: 'MRP (₹, optional)', type: 'number', min: 0, max: 1000000 },
  tog('inStock', 'Available to buy (switch off to show “Out of stock”)'),
  tog('trackStock', 'Count stock: sales take items off the count, and the product shows out of stock at zero'),
  { key: 'stock', label: 'Items in stock (when counting stock)', type: 'number', min: 0, max: 1000000 },
  { key: 'lowStockAt', label: 'Warn me on the dashboard when stock falls to (optional)', type: 'number', min: 0, max: 100000 },
  { key: 'gstRate', label: 'GST rate', type: 'select', options: RATE_OPTIONS },
  { key: 'returns', label: 'Returns', type: 'select', options: [['', 'Use the store setting (Payments and delivery)'], ['days', 'Returns allowed'], ['none', 'No returns on this product']] },
  { key: 'returnDays', label: 'Days to return it (when returns are allowed)', type: 'number', min: 1, max: 90 },
  { key: 'cod', label: 'Cash on delivery', type: 'select', options: [['', 'Use the store setting (Payments and delivery)'], ['yes', 'Allowed for this product'], ['no', 'Not allowed for this product']] },
  { key: 'dispatchDays', label: 'Working days to send this product (optional, overrides the store setting)', type: 'number', min: 0, max: 30 },
  { key: 'maxPerOrder', label: 'Most a customer can buy in one order (optional, up to 20)', type: 'number', min: 1, max: 20 },
  t('hsn', 'HSN code for invoices (optional, 4 to 8 digits)', { max: 8, placeholder: '3305' }),
  t('sku', 'SKU or item code (optional, only you see this)', { max: 40 }),
  t('badge', 'Small tag on the photo (optional)', { max: 24, placeholder: 'Bestseller' }),
  { key: 'images', label: 'Photos (the first one is the main photo)', type: 'images', max: 10 },
  list('benefits', 'Benefits', [t('title', 'Title', { max: 80 }), ta('text', 'Text', { max: 600 })], { itemTitle: 'title', max: 10 }),
  img('benefitImage', 'Photo next to benefits'),
  list('howTo', 'How to use', [t('title', 'Title', { max: 80 }), ta('text', 'Text', { max: 600 })], { itemTitle: 'title', max: 10 }),
  img('howImage', 'Photo next to how to use'),
];

export const OFFER_FIELDS = [
  t('name', 'Offer name (only you see this)', { max: 80, required: true, placeholder: 'Diwali sale' }),
  { key: 'kind', label: 'Type of discount', type: 'select', options: [['percent', 'Percent off'], ['flat', 'Rupees off']] },
  { key: 'value', label: 'Discount amount', type: 'number', min: 1, max: 100000, required: true },
  { key: 'code', label: 'Coupon code (leave empty to cut the price for everyone)', type: 'code' },
  { key: 'minOrder', label: 'Minimum cart value for the code (₹, optional)', type: 'number', min: 0, max: 1000000 },
  { key: 'maxUses', label: 'How many paid orders can use the code in total (empty for no limit)', type: 'number', min: 1, max: 1000000 },
  tog('oncePerCustomer', 'Each customer (phone number) can use the code only once'),
  tog('showCode', 'Show this code to shoppers on the product page, cart and checkout (they still have to tap Apply)'),
  { key: 'productSlugs', label: 'Products (choose none for all products)', type: 'products' },
  t('badge', 'Tag shown on products (optional)', { max: 24, placeholder: 'Diwali offer' }),
  { key: 'startsAt', label: 'Starts (optional)', type: 'datetime' },
  { key: 'endsAt', label: 'Ends (optional)', type: 'datetime' },
  tog('active', 'Offer is switched on'),
];
