export const mediaFile = (name) => /^[0-9a-f]{32}\.webp$/.test(name || '');
export const localMedia = (url) => /^\/media\/[0-9a-f]{32}\.webp$/.test(url || '');
