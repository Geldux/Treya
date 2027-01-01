// Built-in content for every part of the site. The live site reads the saved version
// from the database; anything not saved yet comes from here. The admin panel opens
// these values the first time a section is edited.
import { heroStats, stories, rootCauses, researchPills, holistic, stagesMale, stagesFemale, timeline, steps, ingredients, reviews, products, productFaqs, faqTabs, posts, hairTest } from './data.js';
import { infoPages } from './pages.js';

const pairs = (list) => list.map(([title, text]) => ({ title, text }));
const qa = (list) => list.map(([q, a]) => ({ q, a }));

export const defaultProducts = products.map((p) => ({
  slug: p.slug,
  name: p.name,
  short: p.short,
  subtitle: p.subtitle,
  size: p.size,
  price: p.price,
  mrp: p.mrp,
  images: p.gallery || [p.image],
  benefits: pairs(p.benefits),
  howTo: pairs(p.howTo),
  badge: '',
  inStock: true,
  benefitImage: p.slug.endsWith('-kit') ? 'ingredients-board' : (p.gallery?.[2] || ''),
  howImage: p.slug.endsWith('-kit') ? 'products-group' : (p.gallery?.[1] || ''),
}));

const settings = {
  brandName: 'Treya',
  tagline: 'Stronger Hair, Healthier You',
  email: 'info@treya.store',
  phone: '',
  whatsapp: '',
  instagram: '', youtube: '', facebook: '', linkedin: '', x: '',
  company: '',
  footerAbout: 'Hair care built around you: a free hair test, a plan made for your hair, and real people to guide you.',
  disclaimer: 'Treya products are for cosmetic and wellness use. They are not meant to diagnose, treat or cure any disease. Results differ from person to person.',
  logo: 'treya-logo-mark',
  logoDark: '',
  logoFooter: 'treya-logo-light',
  seoTitle: 'Treya | Hair care made for you',
  seoDescription: 'Take the free Treya hair test and get a hair care plan, diet guidance and coach support made for you.',
  paymentNote: '',
  checkoutLabel: 'Checkout',
  addToCartLabel: 'Add to cart',
};

const announcement = {
  dismissible: true,
  scroll: false,
  messages: [
    { on: false, text: 'Free delivery on orders above ₹ 999', linkLabel: 'Shop now', link: '/collections/all-products/', style: 'forest', startsAt: '', endsAt: '' },
  ],
};

const navigation = {
  headerLinks: [
    { label: 'Shop', link: '/collections/all-products/' },
    { label: 'Hair test', link: '/hair-test/' },
    { label: 'Our story', link: '/pages/about-us/' },
    { label: 'FAQs', link: '/pages/faq/' },
  ],
  headerButton: { label: 'Take the hair test', link: '/hair-test/' },
  stickyButton: { show: true, label: 'Take the hair test', link: '/hair-test/' },
  menu: [
    { label: 'Returns & Refunds', icon: 'refund', link: '/pages/return-policy/', children: [] },
    { label: 'Take the Hair Test', icon: 'test', link: '/hair-test/', children: [] },
    { label: 'Hair Science', icon: 'science', link: '', children: [
      { label: 'How hair grows', link: '/blogs/all/how-hair-grows/' },
      { label: 'Stress and hair', link: '/blogs/all/stress-and-hair/' },
      { label: 'Food for hair', link: '/blogs/all/foods-for-hair/' },
    ] },
    { label: 'Customer Stories', icon: 'stories', link: '/#stories', children: [] },
    { label: 'Blogs', icon: 'blog', link: '/blogs/all/', children: [] },
    { label: 'Combos', icon: 'combo', link: '/collections/all-products/', children: [] },
    { label: 'Money Back Promise', icon: 'shield', link: '/pages/money-back-policy/', children: [] },
    { label: 'Our Story', icon: 'leaf', link: '/pages/about-us/', children: [] },
    { label: 'FAQs', icon: 'help', link: '/pages/faq/', children: [] },
  ],
  menuShowProducts: true,
  menuButton: { label: 'Take the hair test', link: '/hair-test/' },
  footerColumns: [
    { title: 'Your journey', links: [{ label: 'Take the hair test', link: '/hair-test/' }, { label: 'Shop products', link: '/collections/all-products/' }, { label: 'Customer stories', link: '/#stories' }, { label: 'Blogs', link: '/blogs/all/' }] },
    { title: 'Company', links: [{ label: 'Our story', link: '/pages/about-us/' }, { label: 'FAQs', link: '/pages/faq/' }, { label: 'Money back promise', link: '/pages/money-back-policy/' }] },
    { title: 'Legal', links: [{ label: 'Privacy policy', link: '/pages/privacy-policy/' }, { label: 'Terms of service', link: '/pages/terms-of-service/' }, { label: 'Return policy', link: '/pages/return-policy/' }, { label: 'Shipping policy', link: '/pages/shipping-policy/' }] },
  ],
};

const home = {
  sections: [
    { id: 'hero', type: 'hero', hidden: false, label: 'Hair care made for you', title: 'Find what’s behind your hair fall, then care for it from the root', text: 'A free two-minute hair test, a plan made for your hair, and a coach to guide you.', button: { label: 'Take the free hair test', link: '/hair-test/' }, image: 'hero-wellness', imageMobile: 'hero-wellness-mobile', footnote: '', stats: heroStats.map((s) => ({ value: s.value, label: s.label, icon: s.icon === 'google' ? 'star' : s.icon, sample: !!s.sample })) },
    { id: 'stories', type: 'stories', hidden: false, eyebrow: 'Real people, real routines', title: 'Customer stories', sample: true, note: '', items: stories.map((s) => ({ before: s.before, after: s.after, quote: s.quote, name: s.name })) },
    { id: 'causes', type: 'causes', hidden: false, eyebrow: 'Why hair falls', title: 'Hair fall rarely has just one cause', text: 'Our hair test looks at six areas of your health and lifestyle together.', items: rootCauses.map((c) => ({ title: c.title, text: c.text, image: c.image })) },
    { id: 'research', type: 'research', hidden: false, eyebrow: 'Built on research', title: 'A plan shaped by what we learn from every hair test', text: 'We track how people respond over months and keep improving the kits and advice we offer.', pills: researchPills.map((p) => ({ icon: p.icon, text: p.text })), link: { label: 'View our research', link: '/blogs/all/' }, pairs: stories.map((s) => ({ before: s.before, after: s.after })), note: '' },
    { id: 'ask', type: 'ask', hidden: false, eyebrow: 'Have questions?', title: 'Talk to a hair coach before you start', text: 'Ask about your hair, the hair test or any product. Write to us and a hair coach will reply.', image: 'hair-coach' },
    { id: 'approach', type: 'approach', hidden: false, eyebrow: 'Our approach', title: 'Three things working together', items: holistic.map((h) => ({ title: h.title, text: h.text, image: h.image })) },
    { id: 'stages', type: 'stages', hidden: false, eyebrow: 'Honest expectations', title: 'Treya is made for these stages', text: 'If your hair loss is beyond these stages, we will tell you so and suggest seeing a doctor.', men: stagesMale.map((s) => ({ label: s.label, image: s.image })), women: stagesFemale.map((s) => ({ label: s.label, image: s.image })) },
    { id: 'timeline', type: 'timeline', hidden: false, eyebrow: 'What to expect', title: 'How change usually looks, month by month', men: timeline.male.map((t) => ({ title: t.kit, text: t.text })), women: timeline.female.map((t) => ({ title: t.kit, text: t.text })), note: '' },
    { id: 'steps', type: 'steps', hidden: false, eyebrow: 'Getting started', title: 'How to get started', items: steps.map((s) => ({ step: s.step, title: s.title, text: s.text, image: s.image })), button: { label: 'Take the hair test', link: '/hair-test/' } },
    { id: 'science', type: 'science', hidden: false, eyebrow: 'Hair science', title: 'Healthy hair starts below the scalp', text: 'Each strand grows from a tiny follicle. When the follicle gets what it needs, from good blood flow to the right nutrients, hair has a better chance to grow strong.', link: { label: 'Read how hair grows', link: '/blogs/all/how-hair-grows/' } },
    { id: 'ingredients', type: 'ingredients', hidden: false, eyebrow: 'From nature', title: 'Ingredients we work with', items: ingredients.map((g) => ({ name: g.name, text: g.text, image: g.image })), moreTitle: 'More in every kit', moreText: 'See what goes into each product', moreButton: { label: 'Explore products', link: '/collections/all-products/' } },
    { id: 'promise', type: 'promise', hidden: false, eyebrow: 'Our promise', title: 'Follow the plan. If it does not help, we will make it right.', text: 'Stay with your plan and talk to your hair coach along the way. Conditions apply to the money back promise.', button: { label: 'Read the terms', link: '/pages/money-back-policy/' } },
    { id: 'reviews', type: 'reviews', hidden: false, title: 'What people say' },
    { id: 'products', type: 'products', hidden: false, eyebrow: 'Shop', title: 'Hair essentials', button: { label: 'View all products', link: '/collections/all-products/' } },
  ],
};

const reviewsDoc = { sample: true, items: reviews.map((r) => ({ name: r.name, text: r.text, rating: 5 })) };

const productPage = {
  badge: 'Made with herbal ingredients',
  taxNote: 'Incl. of all taxes',
  perks: [{ icon: 'leaf', text: 'Herbal blend' }, { icon: 'people', text: 'Coach support' }, { icon: 'shield', text: 'Money back promise' }],
  faqs: qa(productFaqs),
  reviewsTitle: 'What people say',
  relatedTitle: 'You may also like',
  shopTitle: 'All products',
  shopText: 'Every Treya product, also available on its own.',
};

const faq = {
  title: 'Questions, answered',
  text: 'Everything people ask us most about Treya, the hair test and your orders.',
  button: { label: 'Take the hair test', link: '/hair-test/' },
  tabs: Object.entries(faqTabs).map(([name, items]) => ({ name, items: qa(items) })),
  askTitle: 'Have more questions?',
  askText: 'Write to us and our team will get back to you.',
};

const pages = {
  list: Object.entries(infoPages).map(([slug, p]) => ({
    slug,
    title: p.title,
    intro: p.intro,
    isDraft: !!p.draft,
    showLogo: !!p.logo,
    sections: p.sections.map(([heading, paras]) => ({ heading, text: paras.join('\n\n') })),
    button: slug === 'about-us' ? { label: 'Take the hair test', link: '/hair-test/' } : { label: '', link: '' },
  })),
};

const blog = {
  title: 'Hair care, explained simply',
  intro: 'Plain guides on hair fall, scalp care, food and routine.',
  ctaTitle: 'Not sure what’s causing your hair fall?',
  ctaText: 'The free hair test takes a few minutes.',
  ctaButton: { label: 'Take the hair test', link: '/hair-test/' },
  posts: posts.map((p) => ({ slug: p.slug, title: p.title, date: p.date, readTime: p.read, image: p.image, excerpt: p.excerpt, body: p.body.join('\n\n') })),
};

// The hair test suggests products from the answers. Each answer can add products.
const suggest = {
  concern: { Thinning: ['hair-serum'], 'Slow growth': ['hair-serum'], 'Dandruff or itchy scalp': ['herb-powder'] },
  stage: { 'Stage 3': ['hair-serum'], 'Stage 4': ['hair-serum'], 'Widening part': ['hair-serum'], 'Visible scalp': ['hair-serum'] },
  diet: { Vegan: ['herb-capsules'], Vegetarian: ['herb-capsules'] },
  stress: { High: ['herb-capsules'] },
  sleep: { 'Less than 5': ['herb-capsules'] },
  scalp: { 'Itchy or flaky': ['herb-powder'], Dry: ['conditioner'] },
};
const opt = (qid, o) => {
  const [label, image] = Array.isArray(o) ? o : [o, ''];
  return { label, image: image || '', suggest: suggest[qid]?.[label] || [] };
};
const hairTestDoc = {
  introTitle: 'Let’s understand your hair',
  introText: 'Ten quick questions about your hair, scalp and routine. It takes about two minutes.',
  introNote: 'Your answers stay on this page. Nothing is saved or sent anywhere.',
  resultTitle: 'Here’s a starting point for your hair',
  resultText: 'Based on your answers, these products could fit your routine. A hair coach can fine tune this with you.',
  resultNote: 'This is general guidance, not medical advice. If your hair loss is sudden or patchy, please see a doctor.',
  alwaysSuggest: ['scalp-oil', 'shampoo'],
  questions: hairTest.map((q) => ({
    id: q.id,
    q: q.q,
    type: q.type,
    options: q.options.map((o) => opt(q.id, o)),
    optionsFemale: (q.optionsFemale || []).map((o) => opt(q.id, o)),
  })),
};

const payments = {
  buyNowLabel: 'Buy now',
  onlinePayments: true,
  payButtonLabel: 'Pay securely',
  shippingFee: 0,
  freeShippingAbove: null,
  minOrder: null,
  checkoutNote: '',
  successTitle: 'Thank you, your order is confirmed',
  successText: 'We have received your payment. Your order and invoice are below, and this page shows when your order ships.',
  whatsappOrders: false,
  whatsappOrderLabel: 'Order on WhatsApp',
  returnDays: null,
  cod: true,
  codMaxOrder: 5000,
  codSuccessText: 'Your order is placed. Please keep the amount ready in cash or UPI when it arrives.',
  prepaidDiscount: 0,
  showDelivery: true,
  dispatchDays: 1,
  dispatchCutoff: 14,
  deliveryMinDays: 3,
  deliveryMaxDays: 7,
};

const tax = {
  enabled: false,
  legalName: '',
  gstin: '',
  address: '',
  state: '',
  pricesIncludeTax: true,
  defaultRate: '18',
  shippingRate: '18',
  invoicePrefix: 'TRY',
  invoiceNote: 'Thank you for shopping with us.',
};

export const defaultContent = { settings, payments, tax, announcement, navigation, home, reviews: reviewsDoc, productPage, faq, pages, blog, hairTest: hairTestDoc };
export const CONTENT_KEYS = Object.keys(defaultContent);
