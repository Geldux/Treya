// All copy here is original Treya text. Prices, numbers, product names and reviews
// are placeholders until Su supplies the real ones (see docs/design-spec.md).

export const img = (name) => `/images/${name}.webp`;

export const heroStats = [
  { value: '2L+', label: 'Happy customers', icon: 'heart', sample: true },
  { value: '91%', label: 'Felt a difference', icon: 'star', sample: true },
  { value: '4.7', label: 'Average rating', icon: 'google', sample: true },
];

export const stories = [
  { id: 1, before: 'story-1-before', after: 'story-1-after', quote: 'I finally have a routine I stick to. Less hair on the pillow and my scalp feels calmer.', name: 'Rahul, 31', sample: true },
  { id: 2, before: 'story-2-before', after: 'story-2-after', quote: 'The oil smells lovely and my weekly head massage is now the best part of Sunday.', name: 'Aditi, 27', sample: true },
  { id: 3, before: 'story-3-before', after: 'story-3-after', quote: 'The hair coach kept things simple. No more random products from the shelf.', name: 'Arjun, 26', sample: true },
];

export const rootCauses = [
  { title: 'Nutrition', text: 'Low protein, iron or vitamins can leave hair thin and brittle.', image: 'cause-nutrition' },
  { title: 'Scalp health', text: 'Buildup, dryness or dandruff makes it harder for hair to grow well.', image: 'cause-scalp' },
  { title: 'Digestion', text: 'What your body absorbs matters as much as what you eat.', image: 'cause-gut' },
  { title: 'Stress & sleep', text: 'Long stretches of stress and short nights often show up in your hair.', image: 'cause-stress-sleep' },
  { title: 'Family history', text: 'Genes shape your hair pattern and how early thinning may start.', image: 'cause-genetics' },
  { title: 'Hormones & metabolism', text: 'Thyroid, PCOS and other changes can affect the hair cycle.', image: 'cause-metabolism' },
];

export const researchPills = [
  { icon: 'people', text: 'Men and women', sample: false },
  { icon: 'layers', text: 'Early to mid stages', sample: false },
  { icon: 'calendar', text: 'Followed month by month', sample: false },
];

export const holistic = [
  { title: 'A kit made for you', text: 'Your hair test decides what goes in your kit, so you only use what your hair needs.', image: 'products-group' },
  { title: 'Food that feeds your hair', text: 'A simple diet plan built around the meals you already eat at home.', image: 'ingredients-board' },
  { title: 'A coach in your corner', text: 'Talk to a hair coach whenever you have a question, from day one to month six.', image: 'hair-coach' },
];

export const stagesMale = [
  { label: 'Stage 1', image: 'stage-1', ok: true },
  { label: 'Stage 2', image: 'stage-3', ok: true },
  { label: 'Stage 3', image: 'stage-5', ok: true },
  { label: 'Stage 4', image: 'stage-7', ok: true },
];
export const stagesFemale = [
  { label: 'Early thinning', image: 'stage-2', ok: true },
  { label: 'Widening part', image: 'stage-4', ok: true },
  { label: 'Visible scalp', image: 'stage-6', ok: true },
];

export const timeline = {
  male: [
    { kit: 'Month 1', text: 'Your routine settles in and shedding starts to slow down.' },
    { kit: 'Month 2', text: 'Scalp feels healthier and hair fall keeps easing.' },
    { kit: 'Month 3', text: 'Fine new hair may start to show along thinner areas.' },
    { kit: 'Month 4', text: 'New strands grow longer and a little thicker.' },
    { kit: 'Month 5', text: 'Hair looks fuller and more even across the scalp.' },
  ],
  female: [
    { kit: 'Month 1', text: 'Your routine settles in and shedding starts to slow down.' },
    { kit: 'Month 2', text: 'Less hair on the pillow and in the shower drain.' },
    { kit: 'Month 3', text: 'Your part line may start to look a little narrower.' },
    { kit: 'Month 4', text: 'Ponytail feels thicker and hair looks healthier.' },
    { kit: 'Month 5', text: 'Hair looks fuller with more volume at the roots.' },
  ],
};

export const steps = [
  { step: 'STEP 1', title: 'Take the hair test', text: 'Answer a few quick questions about your hair, scalp, health and routine.', image: 'cause-scalp' },
  { step: 'STEP 2', title: 'Get your plan', text: 'See what may be behind your hair fall and the kit suggested for you.', image: 'products-group' },
  { step: 'STEP 3', title: 'Start with your coach', text: 'Follow your plan with a hair coach checking in along the way.', image: 'hair-coach' },
];

export const ingredients = [
  { name: 'Rosemary', text: 'A fresh, fragrant herb loved in scalp oils and rinses.', image: 'ingredient-rosemary' },
  { name: 'Sweet root', text: 'Dried root sticks used in traditional hair care blends.', image: 'ingredient-root-sticks' },
  { name: 'Tree bark', text: 'Sun dried bark that adds earthy depth to herbal oils.', image: 'ingredient-bark' },
  { name: 'Climbing vine', text: 'A hardy vine stem used across classic wellness recipes.', image: 'ingredient-vine-stem' },
  { name: 'White blossom', text: 'Soft fragrant flowers that make every oiling a treat.', image: 'ingredient-blossom' },
  { name: 'Green sprouts', text: 'Young shoots picked fresh for gentle plant goodness.', image: 'ingredient-sprouts' },
  { name: 'Herb leaves', text: 'Leafy greens steeped slowly into nourishing blends.', image: 'ingredient-leaf-branch' },
  { name: 'Wild roots', text: 'Whole roots cleaned and dried the traditional way.', image: 'ingredient-roots' },
  { name: 'Oil capsules', text: 'Easy daily softgels to sit alongside your routine.', image: 'ingredient-oil-capsules' },
];

export const reviews = [
  { name: 'Priya S.', text: 'Ordered the starter kit. Delivery was quick and the oil is not sticky at all. Happy so far.', sample: true },
  { name: 'Mohit K.', text: 'Good packaging and the hair test was fun to take. The coach call helped me understand my routine.', sample: true },
  { name: 'Neha R.', text: 'The serum dries fast and does not make my hair greasy. Will reorder.', sample: true },
  { name: 'Imran A.', text: 'Customer care answered my email the same day when I had a question about my order.', sample: true },
  { name: 'Kavya P.', text: 'I like that it is all herbal. The mask powder is easy to mix and smells earthy and fresh.', sample: true },
];

export const products = [
  { slug: 'scalp-oil', gallery: ['product-scalp-oil', 'product-scalp-oil-detail', 'ingredient-rosemary'], name: 'Treya Hair Oil with Herbal Extracts', short: 'Treya Hair Oil', price: 449, mrp: 599, image: 'product-scalp-oil', size: '100 ml',
    subtitle: 'A light herbal oil for regular scalp massage and softer, shinier hair.',
    benefits: [['Easy weekly ritual', 'Warm a few drops between your palms and massage into the scalp for five minutes.'], ['Light, non sticky feel', 'Absorbs quickly so you can wash it out the same day.'], ['Calming scent', 'A gentle herbal aroma that makes oiling feel relaxing.']],
    howTo: [['How to use', 'Part your hair into sections and apply to the scalp with your fingertips. Massage gently, leave for at least an hour, then wash.'], ['How often', 'Two to three times a week, or as your hair coach suggests.']] },
  { slug: 'hair-serum', gallery: ['product-hair-serum', 'product-hair-serum-detail', 'ingredient-blossom'], name: 'Treya Root Serum, Daily Scalp Drops', short: 'Treya Root Serum', price: 699, mrp: 899, image: 'product-hair-serum', size: '50 ml',
    subtitle: 'Lightweight drops for the scalp that fit easily into your morning routine.',
    benefits: [['Leave in formula', 'No rinsing needed, apply and style as usual.'], ['Precise dropper', 'Puts the serum right where you want it.'], ['Dries fast', 'No greasy look on your hair.']],
    howTo: [['How to use', 'Apply a few drops on a dry scalp along thinner areas and massage lightly.'], ['How often', 'Once a day, or as your hair coach suggests.']] },
  { slug: 'shampoo', gallery: ['product-shampoo', 'product-shampoo-detail', 'ingredient-leaf-branch'], name: 'Treya Gentle Cleanse Shampoo', short: 'Treya Shampoo', price: 349, mrp: 449, image: 'product-shampoo', size: '200 ml',
    subtitle: 'A mild everyday shampoo that cleans without leaving hair dry.',
    benefits: [['Gentle on the scalp', 'Cleans away oil and buildup with a soft lather.'], ['Everyday use', 'Mild enough for frequent washing.'], ['Fresh finish', 'Leaves hair light and easy to manage.']],
    howTo: [['How to use', 'Massage into wet hair and scalp, then rinse well.'], ['How often', 'Two to four times a week.']] },
  { slug: 'conditioner', gallery: ['product-conditioner', 'product-conditioner-detail', 'ingredient-sprouts'], name: 'Treya Soft Finish Conditioner', short: 'Treya Conditioner', price: 379, mrp: 499, image: 'product-conditioner', size: '200 ml',
    subtitle: 'A light conditioner that helps detangle and smooth lengths.',
    benefits: [['Easy detangling', 'Fewer knots means less breakage when combing.'], ['Soft lengths', 'Leaves hair smooth without weighing it down.'], ['Quick rinse', 'Works in a minute or two.']],
    howTo: [['How to use', 'Apply to lengths and ends after shampoo, leave for two minutes, rinse.'], ['How often', 'After every wash.']] },
  { slug: 'herb-capsules', gallery: ['product-herb-capsules', 'product-herb-capsules-detail', 'ingredient-roots'], name: 'Treya Daily Herb Capsules', short: 'Treya Herb Capsules', price: 599, mrp: 799, image: 'product-herb-capsules', size: '60 capsules',
    subtitle: 'A daily herbal supplement to pair with your hair routine.',
    benefits: [['Simple daily habit', 'Take with your meals, no prep needed.'], ['Plant based blend', 'Made with herbs used in traditional wellness.'], ['Pairs with your kit', 'Designed to sit alongside your topical routine.']],
    howTo: [['How to use', 'Take as directed on the pack, after meals with water.'], ['Please note', 'Check with your doctor first if you are pregnant, nursing or on medication.']] },
  { slug: 'herb-powder', gallery: ['product-herb-powder', 'product-herb-powder-detail', 'ingredient-bark'], name: 'Treya Herbal Hair Mask Powder', short: 'Treya Hair Mask', price: 299, mrp: 399, image: 'product-herb-powder', size: '100 g',
    subtitle: 'A herbal powder you mix into a paste for a weekly hair mask.',
    benefits: [['Weekly reset', 'A relaxing mask for scalp and lengths.'], ['Mix your way', 'Blend with water, curd or aloe gel.'], ['Resealable pouch', 'Stays fresh between uses.']],
    howTo: [['How to use', 'Mix with water into a smooth paste, apply to scalp and hair, leave for 20 minutes, rinse.'], ['How often', 'Once a week.']] },
  { slug: 'starter-kit', gallery: ['products-group', 'product-scalp-oil', 'product-shampoo', 'product-conditioner'], name: 'Treya Starter Kit: Oil, Shampoo and Conditioner', short: 'Treya Starter Kit', price: 999, mrp: 1547, image: 'products-group', size: '1 kit (3 products)',
    subtitle: 'The three basics of a good hair routine in one box, at a better price.',
    benefits: [['Everything to begin', 'Oil before you wash, then a gentle shampoo and a light conditioner.'], ['Saves you money', 'Costs less than buying the three separately.'], ['Easy to follow', 'A simple card in the box shows what to use and when.']],
    howTo: [['How to use', 'Oil your scalp an hour before washing, shampoo, then condition your lengths.'], ['How often', 'Two to three times a week.']] },
  { slug: 'complete-kit', gallery: ['products-group', 'product-scalp-oil', 'product-hair-serum', 'product-shampoo', 'product-conditioner', 'product-herb-capsules', 'product-herb-powder'], name: 'Treya Complete Hair Kit, One Month Routine', short: 'Treya Complete Kit', price: 2199, mrp: 3644, image: 'products-group', size: '1 kit (6 products)',
    subtitle: 'All six Treya products for a full month of care, inside and out.',
    benefits: [['Full routine', 'Oil, serum, shampoo, conditioner, capsules and a weekly mask.'], ['Best value', 'Our biggest saving compared with buying each one.'], ['Coach support', 'Comes with a free chat with a Treya hair coach.']],
    howTo: [['How to use', 'Follow the routine card in the box, or ask your hair coach to tailor it.'], ['Please note', 'Check with your doctor before taking the capsules if you are pregnant, nursing or on medication.']] },
];

export const productFaqs = [
  ['When will I notice a change?', 'Hair grows slowly, so give any routine at least three to five months of regular use before judging it.'],
  ['Can I use this with my current products?', 'Usually yes. If you are unsure, ask your hair coach before mixing routines.'],
  ['Is it suitable for men and women?', 'Yes, unless the pack says otherwise.'],
  ['How should I store it?', 'Keep it in a cool, dry place away from direct sunlight.'],
];

export const faqTabs = {
  PRODUCT: [
    ['What does Treya offer?', 'Treya offers hair care kits matched to the answers you give in our free hair test, along with a diet plan and support from a hair coach.'],
    ['Who can use Treya?', 'Adults dealing with hair fall, thinning or scalp concerns. If you have a medical condition, check with your doctor first.'],
    ['Is it for men or women?', 'Both. The hair test asks different questions so your plan suits you.'],
    ['How do I use the products?', 'Every kit comes with a simple routine card, and your hair coach can walk you through it.'],
    ['Can I use Treya on coloured or treated hair?', 'Most products are gentle enough, but do a patch test first and ask your coach if you are unsure.'],
    ['Can I buy products one by one?', 'Yes, every product is also available on its own from the shop page.'],
  ],
  COMPANY: [
    ['Who is behind Treya?', 'Treya is built by a small team that cares about honest, simple hair care. Our full story is on the Our Story page.'],
    ['How do I reach you?', 'Email us at info@treya.store and our team will get back to you.'],
  ],
  ORDER: [
    ['How do I place an order?', 'Add products to your cart and go to checkout. Pay online with UPI, cards, net banking or wallets, or choose cash on delivery where offered.'],
    ['Can I change or cancel my order?', 'You can cancel only before the order is sent. Write to us as soon as possible. Once sent it cannot be cancelled.'],
  ],
  SHIPPING: [
    ['Where do you deliver?', 'We deliver across India.'],
    ['How do I track my order?', 'Open Find your order and enter your order number and mobile number.'],
  ],
};

export const posts = [
  { slug: 'how-hair-grows', title: 'How hair grows, and why it falls', date: '2026-12-01', read: '4 min read', image: 'cause-scalp',
    excerpt: 'A plain guide to the hair growth cycle and what can push more strands into shedding.',
    body: ['Every strand on your head goes through a cycle of growing, resting and shedding. Losing some hair every day is a normal part of that cycle.', 'Hair fall becomes a worry when the balance tips, with more strands shedding than growing back. Stress, diet, sleep, hormones and family history can all play a part.', 'Understanding which of these applies to you is the first step to choosing the right routine.'] },
  { slug: 'foods-for-hair', title: 'Everyday foods that support healthy hair', date: '2026-11-20', read: '5 min read', image: 'cause-nutrition',
    excerpt: 'Simple, home cooked meals can give your hair the protein and nutrients it needs.',
    body: ['Hair is mostly made of protein, so meals with dal, paneer, eggs, curd or sprouts help.', 'Leafy greens, seeds and seasonal fruit add iron and vitamins.', 'Drinking enough water and eating at regular times also makes a difference over months.'] },
  { slug: 'stress-and-hair', title: 'Stress, sleep and your hair', date: '2026-11-08', read: '3 min read', image: 'cause-stress-sleep',
    excerpt: 'Why a hard few months can show up in your hairbrush later, and what helps.',
    body: ['Stress can push more hair into the shedding phase, often a few months after the stressful period.', 'Regular sleep, short walks and small daily breaks help your body recover.', 'If hair fall continues, take the hair test to look at other possible causes.'] },
  { slug: 'oiling-the-right-way', title: 'Oiling your hair the right way', date: '2026-10-25', read: '4 min read', image: 'ingredients-board',
    excerpt: 'How much oil, how long to leave it and how to wash it out without stripping your scalp.',
    body: ['Use a small amount and focus on the scalp, not just the lengths.', 'Massage gently with your fingertips for a few minutes.', 'Leave it for an hour or two and wash with a mild shampoo.'] },
];

export const hairTest = [
  { id: 'gender', q: 'Who is this hair test for?', type: 'single', options: ['Male', 'Female'] },
  { id: 'age', q: 'How old are you?', type: 'single', options: ['Under 20', '20 to 29', '30 to 39', '40 to 49', '50 or above'] },
  { id: 'concern', q: 'What is your main hair concern?', type: 'single', options: ['Hair fall', 'Thinning', 'Dandruff or itchy scalp', 'Slow growth', 'Early greying'] },
  { id: 'stage', q: 'Which picture looks closest to your hair today?', type: 'image', options: [['Stage 1', 'stage-1'], ['Stage 2', 'stage-3'], ['Stage 3', 'stage-5'], ['Stage 4', 'stage-7']],
    optionsFemale: [['Early thinning', 'stage-2'], ['Widening part', 'stage-4'], ['Visible scalp', 'stage-6']] },
  { id: 'duration', q: 'How long have you noticed this?', type: 'single', options: ['Less than 3 months', '3 to 6 months', '6 to 12 months', 'More than a year'] },
  { id: 'family', q: 'Does anyone in your family have thinning hair?', type: 'single', options: ['Yes, father’s side', 'Yes, mother’s side', 'Both sides', 'No', 'Not sure'] },
  { id: 'stress', q: 'How would you describe your stress lately?', type: 'single', options: ['Low', 'Moderate', 'High'] },
  { id: 'sleep', q: 'How many hours do you usually sleep?', type: 'single', options: ['Less than 5', '5 to 7', '7 or more'] },
  { id: 'diet', q: 'What best describes your diet?', type: 'single', options: ['Vegetarian', 'Eggetarian', 'Non vegetarian', 'Vegan'] },
  { id: 'scalp', q: 'How does your scalp usually feel?', type: 'single', options: ['Oily', 'Dry', 'Normal', 'Itchy or flaky'] },
];
