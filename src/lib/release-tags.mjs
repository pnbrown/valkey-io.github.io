// Ordering of release tags within one line ("9.0.4", "9.2.0-rc2"). No Astro imports, so it can be unit tested.
const part = (tag, i) => parseInt(String(tag).split('.')[i] ?? '', 10) || 0;
const rc = (tag) => parseInt(/-rc(\d+)/.exec(String(tag))?.[1] ?? '', 10) || 0;
const pre = (tag) => /-/.test(String(tag));

/** Sort compare, newest first: higher patch, then a final release before its candidates, then the higher candidate. */
export const newerFirst = (a, b) => part(b, 2) - part(a, 2) || Number(pre(a)) - Number(pre(b)) || rc(b) - rc(a);
