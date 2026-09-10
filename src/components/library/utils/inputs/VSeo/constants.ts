/**
 * Shared constants for the SEO editor.
 *
 * The length windows are Google's practical pixel limits expressed in
 * characters. They are guidance, not validation: going over does not block a
 * save, it just greys the counter.
 */

export const TITLE_MIN = 30;
export const TITLE_MAX = 60;
export const TITLE_HARD_MAX = 70;

export const DESCRIPTION_MIN = 70;
export const DESCRIPTION_MAX = 160;
export const DESCRIPTION_HARD_MAX = 320;

export const OG_TYPE_OPTIONS = [
	// Empty means "let the page decide" — a product page picks product, a
	// static page picks website. Pinning a value here overrides that.
	{ label: 'Auto (match the page type)', value: '' },
	{ label: 'Website', value: 'website' },
	{ label: 'Article', value: 'article' },
	{ label: 'Book', value: 'book' },
	{ label: 'Profile', value: 'profile' },
];

export const TWITTER_CARD_OPTIONS = [
	{ label: 'Large image summary (default)', value: '' },
	{ label: 'Large image summary', value: 'summary_large_image' },
	{ label: 'Summary', value: 'summary' },
	{ label: 'App', value: 'app' },
	{ label: 'Player', value: 'player' },
];

export const IMAGE_PREVIEW_OPTIONS = [
	{ label: 'Large (recommended)', value: 'large' },
	{ label: 'Standard', value: 'standard' },
	{ label: 'None', value: 'none' },
];

export const CHANGE_FREQUENCY_OPTIONS = [
	{ label: 'Always', value: 'always' },
	{ label: 'Hourly', value: 'hourly' },
	{ label: 'Daily', value: 'daily' },
	{ label: 'Weekly', value: 'weekly' },
	{ label: 'Monthly', value: 'monthly' },
	{ label: 'Yearly', value: 'yearly' },
	{ label: 'Never', value: 'never' },
];

/**
 * Which JSON-LD generator the frontend should run for this page.
 * 'auto' lets the page pick from its own kind, which is right almost always.
 */
export const SCHEMA_TYPE_OPTIONS = [
	{ label: 'Auto (match the page type)', value: 'auto' },
	{ label: 'None', value: 'none' },
	{ label: 'Web Page', value: 'WebPage' },
	{ label: 'Article', value: 'Article' },
	{ label: 'Blog Posting', value: 'BlogPosting' },
	{ label: 'Product', value: 'Product' },
	{ label: 'Tourist Trip', value: 'TouristTrip' },
	{ label: 'Tourist Destination', value: 'TouristDestination' },
	{ label: 'Place', value: 'Place' },
	{ label: 'Organization', value: 'Organization' },
	{ label: 'Local Business', value: 'LocalBusiness' },
	{ label: 'FAQ Page', value: 'FAQPage' },
	{ label: 'Job Posting', value: 'JobPosting' },
	{ label: 'Service', value: 'Service' },
];

export const SITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000';

/**
 * This admin's theme (`src/theme/colors.theme.ts`) overrides the entire
 * Chakra `gray` and `green` scales with near-arbitrary values — `gray.300`,
 * `gray.400`, `gray.600` and `gray.700` all resolve to plain black, `gray.900`
 * to the literal CSS keyword `green`, and `green.500`/`green.600` to black as
 * well. Using any of those tokens for text renders invisibly in dark mode
 * (black-on-black) or illegibly against a black background in light mode.
 * `useColorModeValue` is also unreliable here (resolves to the dark branch
 * even in light mode) — see the `akashbari-seo-system` / `vestra-admin-color-mode`
 * memories, and docs-for-agents/seo-system.md.
 *
 * Every text colour in the SEO editor is therefore a literal hex pair here,
 * never a theme token, applied through `tone()`.
 */
export const TEXT_FAINT = { light: '#8A94A3', dark: '#7C8794' };
export const TEXT_MUTED = { light: '#5F6B7A', dark: '#9AA5B1' };
export const TEXT_BODY = { light: '#3D4552', dark: '#D7DCE3' };
export const TEXT_STRONG = { light: '#1F2530', dark: '#F0F2F5' };
export const SUCCESS = { light: '#2F855A', dark: '#5FD98A' };
export const WARNING = { light: '#B7791F', dark: '#F2B355' };
export const DANGER = { light: '#C53030', dark: '#FC8181' };
export const CARD_BG = { light: '#F7F8FA', dark: 'rgba(255,255,255,0.03)' };
export const CARD_BORDER = { light: '#E4E4E4', dark: 'rgba(255,255,255,0.14)' };

/** Spreadable {color, _dark:{color}} props for a light/dark hex pair. */
export const tone = (pair: { light: string; dark: string }) => ({
	color: pair.light,
	_dark: { color: pair.dark },
});
