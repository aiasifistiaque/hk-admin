import type { NavItem } from '../nav/sidebar/useSidebarNav';

/**
 * HK's sidebar (HK-18): DiziCashier's groups as the backend sends them (`GET /sidebar/crm/accounting`), with the
 * backend's one "Online store" group replaced by the two HK needs — **Online Orders** (the website's orders by status,
 * custom orders, coupons) and **Website** (the pages the storefront reads) — and the entries other work orders add.
 * The panel owns this: a new page is listed here, not in the backend.
 */

type Entry = [title: string, href: string, icon: string, path?: string];

const section = (title: string, icon: string, entries: Entry[]): NavItem[] =>
	entries.map(([t, href, ic, path], i) => ({
		title: t,
		href,
		icon: ic,
		path: path || href.replace(/^\//, '').split('?')[0].replace(/\//g, '-'),
		...(i === 0 ? { startOfSection: true, sectionTitle: title, sectionIcon: icon } : {}),
	})) as NavItem[];

/** The group heads' own icons (a Lucide name each). */
const ONLINE_ORDERS: Entry[] = [
	['Orders', '/online-orders', 'shopping-bag', 'online-orders'],
	['Pending Orders', '/online-orders?status=pending', 'clock', 'online-orders-pending'],
	['Custom Orders', '/custom-order', 'clipboard-pen'],
	['Coupons', '/coupons', 'ticket'],
	['Discounts', '/discounts', 'percent'],
	['Couriers', '/couriers', 'truck'],
];

const WEBSITE: Entry[] = [
	['Banners', '/banners', 'image'],
	['Contents', '/contents', 'file-text'],
	['Blogs', '/articles', 'newspaper'],
	['SEO', '/seo', 'search'],
	['Collections', '/collections', 'layers'],
	['Brands', '/brands', 'tag'],
	['Store Locators', '/storelocators', 'map-pin'],
];

/** Entries other work orders add to a DiziCashier group: { group title: [entries] }, in the group's order. */
const ADDED: Record<string, Entry[]> = {
	// The attributes variants are built from (Colour, Size, …): their own page, not a Settings tab.
	Tools: [['Product Settings', '/product-settings', 'sliders-horizontal']],
};

/** Groups cut from the backend's list (they are rebuilt above). */
const REPLACED = new Set(['Online store']);

export const hkNav = (items: NavItem[]): NavItem[] => {
	if (!Array.isArray(items) || !items.length) return items;
	// Cut the replaced groups, remember where Tools starts: the new groups go before it.
	const out: NavItem[] = [];
	let skipping = false;
	let current = '';
	for (const item of items) {
		if (item.startOfSection) {
			current = item.sectionTitle || '';
			skipping = REPLACED.has(current);
		}
		if (skipping) continue;
		// "Settings" is the books' settings page (/accounting-settings); /settings is the profile page.
		out.push(item.href === '/settings' || item.path === 'settings' ? { ...item, href: '/accounting-settings', path: 'accounting-settings' } : item);
	}
	// Entries added to an existing group go at its end.
	Object.entries(ADDED).forEach(([group, entries]) => {
		const heads = out.map((i, n) => (i.startOfSection ? n : -1)).filter(n => n >= 0);
		const at = heads.find(n => out[n].sectionTitle === group);
		if (at === undefined) return;
		const next = heads.find(n => n > at);
		const end = next === undefined ? out.length : next;
		const extra = entries
			.filter(([, href]) => !out.some(i => i.href === href))
			.map(([t, href, ic, path]) => ({ title: t, href, icon: ic, path: path || href.replace(/^\//, '').split('?')[0].replace(/\//g, '-') })) as NavItem[];
		out.splice(end, 0, ...extra);
	});
	const tools = out.findIndex(i => i.startOfSection && i.sectionTitle === 'Tools');
	const added = [...section('Online Orders', 'shopping-bag', ONLINE_ORDERS), ...section('Website', 'globe', WEBSITE)];
	if (tools === -1) out.push(...added);
	else out.splice(tools, 0, ...added);
	return out;
};
