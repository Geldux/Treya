// Contact links built from the settings saved in the admin panel. Empty values hide the link.
export function contact(s = {}) {
  const phoneDigits = String(s.phone || '').replace(/[^\d+]/g, '');
  const wa = String(s.whatsapp || '').replace(/\D/g, '');
  const social = { instagram: s.instagram, youtube: s.youtube, facebook: s.facebook, linkedin: s.linkedin, x: s.x };
  return {
    email: s.email || '',
    emailHref: s.email ? `mailto:${s.email}` : '',
    phone: s.phone || '',
    phoneHref: phoneDigits.length >= 6 ? `tel:${phoneDigits}` : '',
    whatsappHref: wa.length >= 8 ? `https://wa.me/${wa}` : '',
    socials: Object.entries(social).filter(([, v]) => v && /^https:\/\//.test(v)),
  };
}
