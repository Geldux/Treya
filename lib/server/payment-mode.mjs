const loopback = (value) => { try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(value).hostname); } catch { return false; } };
export const testMode = () => (process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_test_');
export const localStockSimulation = () => process.env.TREYA_TEST_STOCK === '1' && !process.env.VERCEL && loopback(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '') && loopback(process.env.RAZORPAY_API_URL || '');
export const testOrders = (method = 'online') => process.env.TREYA_TEST_ORDERS === '1' || process.env.VERCEL_ENV === 'preview' || (testMode() && (method !== 'cod' || !localStockSimulation()));
export const stockAllowed = (order) => !order.test || localStockSimulation();
export const gatewayModeAllowed = () => { const id = process.env.RAZORPAY_KEY_ID || ''; return /^rzp_(test|live)_[A-Za-z0-9]+$/.test(id) && (!id.startsWith('rzp_live_') || (process.env.TREYA_ALLOW_LIVE_PAYMENTS === '1' && !testOrders('online'))); };
