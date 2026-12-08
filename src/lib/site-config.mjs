// Site-wide settings that lived in config.toml [extra] under Zola.
//
// banner: Markdown shown in a dismissible strip above the header on every page (empty = no banner).
//   Edit it here, for example:
//     export const banner = 'Valkey 9.2 is here. [Download now](/download/9.2/)';
//   The SITE_BANNER environment variable overrides it, which is handy for a one-off preview build.
//   A visitor who closes the banner does not see it again for 24 hours (public/assets/js/nav.js).
export const banner = process.env.SITE_BANNER ?? '';
