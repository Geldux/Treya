// Brand and contact details. Leave a value empty ('') to hide it on the site until it is ready.
export const site = {
  name: 'Treya',
  tagline: 'Stronger Hair, Healthier You',
  email: 'info@treya.com',
  emailHref: 'mailto:info@treya.com',
  phone: '', // e.g. '+91 98765 43210'. Empty hides every phone link.
  phoneHref: '',
  whatsappHref: '', // e.g. 'https://wa.me/919876543210'. Empty hides every WhatsApp link.
  social: { instagram: '', youtube: '', facebook: '', linkedin: '', x: '' }, // add profile links to show the icons
  company: 'Treya Wellness Pvt. Ltd., New Delhi, India', // TODO confirm registered name and address
};

export const socialLinks = () => Object.entries(site.social).filter(([, href]) => href);

// Shown as small "Sample" badges so nobody mistakes placeholder numbers or reviews for real ones.
export const SHOW_SAMPLE_BADGES = true;
