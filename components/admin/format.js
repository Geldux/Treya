export const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');
export const rupees = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;
