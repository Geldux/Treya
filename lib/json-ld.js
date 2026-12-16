// Structured data for search engines. "<" is escaped so saved text can never close the script tag.
export const jsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
