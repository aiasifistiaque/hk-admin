/**
 * Which panel this build is (docs: backend/docs/multi-tenancy, D7/D8).
 *
 * This repo (mint-tenant) is the tenant panel only. It started as a copy of
 * the super-admin panel (mint-admin), whose components branch on
 * IS_TENANT_PANEL; here it is always on. Run it with
 * NEXT_PUBLIC_BACKEND=<api>/tenant/api.
 *
 * No imports here: the store and the API slice read this module.
 */
export type Panel = 'admin' | 'tenant';

export const PANEL: Panel = 'tenant';
export const IS_TENANT_PANEL = true;

/**
 * This build is the commerce panel (mint-commerce; backend docs/commerce-panel):
 * a copy of the tenant panel for a store's own people. They sign in with a
 * store login (PanelAdmin) made in the tenant panel, work inside that one
 * store, and never see building, settings, other projects or the organization.
 * Its account calls (`auth/…`) go to the tenant API's `panel/auth/…`.
 */
const DEFAULT_APP = 'accounting';
export const IS_COMMERCE_PANEL = true;

/**
 * Which app this build is (backend docs/panel-users PU-04, docs/accounting D7): the commerce panel for stores' logins
 * (commerce.mintapp.site), the panel app for every other project's panel users (panel.tcrypt.site), or Mint
 * Accounting for accounting projects' logins (this repo, mint-accounting — `NEXT_PUBLIC_PANEL_APP=accounting`, the
 * default here; accounting.tcrypt.site). The sign-in sends it, so a login opens only in its own app.
 */
const APP = process.env.NEXT_PUBLIC_PANEL_APP || DEFAULT_APP;
export const PANEL_APP: 'commerce' | 'panel' | 'accounting' = APP === 'accounting' ? 'accounting' : APP === 'panel' ? 'panel' : 'commerce';
/** Mint Accounting (backend docs/accounting): DiziCashier's books in Mint's look. */
export const IS_ACCOUNTING_PANEL = PANEL_APP === 'accounting';
/** Not a store: the panel app, or Mint Accounting. */
export const IS_APP_PANEL = PANEL_APP !== 'commerce';
export const APP_NAME = 'HK Lifestyle';
/** What the app calls the project it works in. */
export const PLACE = 'company';

/* ------------------------------------------------- a project's own address */

/**
 * A project's own address (backend docs/spaces): <publicSlug>.mintapp.dev, all served by this app (a Vercel
 * wildcard). On one, the sign-in page shows that project and only its logins sign in; every key this app keeps in
 * localStorage carries the space, so two spaces never share a sign-in — on localhost (<space>.localhost:3710) too.
 * NEXT_PUBLIC_SPACE forces one (a dev server on plain localhost).
 */
export const SPACE_DOMAIN = (process.env.NEXT_PUBLIC_SPACE_DOMAIN || 'mintapp.dev').toLowerCase();

/** The space a host names: 'acme.mintapp.dev' / 'acme.localhost' → 'acme'; anything else → null. */
export const spaceFromHost = (host = ''): string | null => {
	const h = host.toLowerCase().replace(/:\d+$/, '');
	for (const base of [SPACE_DOMAIN, 'localhost']) {
		if (!h.endsWith(`.${base}`)) continue;
		const label = h.slice(0, -base.length - 1);
		return /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/.test(label) ? label : null;
	}
	return null;
};

/** This tab's space, or null (panel.tcrypt.site, plain localhost). */
export const SPACE: string | null = null;

/** A localStorage key, kept apart per space. */
export const spaceKey = (key: string): string => (SPACE ? `${key}:${SPACE}` : key);

/** Where the store login's project is remembered (its publicSlug), set at sign-in. */
export const COMMERCE_PROJECT_KEY = spaceKey('MINT_COMMERCE_PROJECT');

/**
 * A demo link's visit (backend docs/panel-users/DEMO_LOGINS.md): its key and when its hour ends, kept
 * after the hour too, so "Your demo has ended" (/demo) can open the same link again. A password
 * sign-in clears it.
 */
export const DEMO_KEY = spaceKey('MINT_DEMO');
export type DemoSession = { key: string; expiresAt: string };

/** This browser's demo visit, or null. */
export const demoSession = (): DemoSession | null => {
	if (typeof window === 'undefined') return null;
	try {
		const d = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null');
		return d && typeof d.key === 'string' && typeof d.expiresAt === 'string' ? d : null;
	} catch {
		return null;
	}
};

/** The store this browser signed in to, or null. */
export const commerceProject = (): string | null => {
	if (typeof window === 'undefined') return null;
	try {
		const slug = localStorage.getItem(COMMERCE_PROJECT_KEY) || '';
		return /^[a-z0-9][a-z0-9-]*$/.test(slug) ? slug : null;
	} catch {
		return null;
	}
};

/**
 * Pages a store login never opens — building, developer tools, settings, the
 * organization and other projects, sign-up. src/proxy.ts and PanelGuard send
 * them to the store's home; the backend refuses their calls anyway (D3/D4).
 */
export const COMMERCE_HIDDEN_PAGES = new Set([
	'_landing', 'builder', 'components', 'dashboard-builder', 'get-started', 'invitations',
	'model-builder', 'notifications', 'org', 'passkey', 'preview', 'project-people',
	'project-settings', 'projects', 'sidebar-builder', 'site-builder', 'website-setup',
	// The public API, PDF templates, automations, webhooks, widgets and payments open for a login that holds the
	// panel key (manage-api / manage-pdf / manage-automations); the backend refuses the calls of one that doesn't.
	// The panel app has no store (docs/panel-users PU-04).
	...(IS_APP_PANEL ? ['store', 'site-setup', 'email-accounts', 'site-builder'] : []),
]);

/** Store pages a store login never opens: building the store again (its settings are theirs, CP-06). */
export const commerceHiddenPath = (path: string): boolean => {
	const segments = path.split(/[?#]/)[0].split('/').filter(Boolean);
	if (COMMERCE_HIDDEN_PAGES.has(segments[0] || '')) return true;
	if (segments[0] === 'store' && segments[1] === 'setup') return true;
	if (segments[0] === 'auth' && segments[1] && segments[1] !== 'login') return true;
	return false;
};

/**
 * HK Lifestyle is one company, not a tenant panel: NEXT_PUBLIC_BACKEND is the server's address and every call goes to
 * `${NEXT_PUBLIC_BACKEND}/api/<path>` (no /p/<project>). BACKEND is that API root.
 */
/** The one company's stand-in project slug: the panel code that asks for the current project always gets this. */
export const COMPANY_SLUG = 'company';

export const BACKEND_ORIGIN = (process.env.NEXT_PUBLIC_BACKEND || 'http://localhost:5096').replace(/\/+$/, '').replace(/\/api$/, '');
export const BACKEND = `${BACKEND_ORIGIN}/api`;

/**
 * Where tenants' sites call: the backend's root (the panel's API address
 * without /tenant/api or /admin/api) — so examples carry the real address.
 */
export const API_ORIGIN = BACKEND_ORIGIN;

/* ------------------------------------------------- the current project */

/**
 * Inside a project, the tenant panel's addresses start with it (docs/
 * multi-tenancy D18): /<project>/<page>, where <project> is the project's
 * publicSlug — so each tab can work in its own project, and a link names the
 * project it's in. src/proxy.ts serves them from the app's own pages:
 *
 *   /acme-store                    → /dashboard
 *   /acme-store/clients            → /t/clients          (a model's table)
 *   /acme-store/clients/<id>       → /view/clients/<id>  (a record)
 *   /acme-store/model-builder/new  → /model-builder/new  (PROJECT_PAGES)
 *
 * Organization and account pages (/projects, /org/…, /settings) have no project.
 */
export const PROJECT_PAGES = new Set([
	'dashboard', 't', 'view', 'write',
	// The books' own pages (Mint Accounting, kept as they are).
	'dashboard-settings',
	'chart-of-accounts',
	'account-statement',
	'payment-method-list',
	'product-prices',
	'product-import',
	'product-barcodes',
	'product-form',
	'product-settings',
	'sale-new',
	'purchase-new',
	'sale-edit',
	'purchase-edit',
	'quotation-new',
	'quotation-edit',
	'sale-print',
	'sale',
	'accounting-reports',
	// HK's own pages (HK-19…22): payments against sales / purchases, the website's orders, a trader's page.
	'online-orders',
	'receive-payment',
	'give-payment',
	'trader',
	'sale-return-new',
	'purchase-return-new',
	'product-return-new',
	'sale-exchange-new',
]);

// Every top-level page folder (next.config.mjs); any other first segment is a project.
const APP_PAGES = new Set(['api', '_next', ...(process.env.NEXT_PUBLIC_APP_PAGES || '').split(',').filter(Boolean)]);

/** Whether an address's first segment names a project rather than one of the app's pages. */
export const isProjectSegment = (segment = ''): boolean => !APP_PAGES.has(segment) && /^[a-z0-9][a-z0-9-]*$/.test(segment);

/**
 * The project (publicSlug) this tab works in. The commerce panel and the panel
 * app take it from the signed-in login, never the address: a login belongs to
 * one project (its username is unique), and the backend keeps its token in it.
 * Their addresses carry no project (/content, /animals/<id>). The tenant panel
 * reads it from the address (/<project>/<page>).
 */
export const getProjectSlug = (): string | null => COMPANY_SLUG;

/** A project's address (the part after /<project>) → the app page that serves it. */
export const projectPagePath = (segments: string[]): string => {
	const [first, ...more] = segments;
	if (!first) return '/dashboard';
	if (PROJECT_PAGES.has(first)) return `/${segments.join('/')}`;
	if (more.length === 1 && more[0] === 'create') return `/t/${first}/create`;
	if (more.length === 1) return `/view/${first}/${more[0]}`;
	return `/t/${segments.join('/')}`;
};

/**
 * An app page's address inside a project (the reverse of projectPagePath):
 * '/t/clients?status=open' → '/acme-store/clients?status=open'. Anything that
 * isn't a project page, or with no project, is returned as it is.
 */
export const projectHref = (href: string, slug: string | null = getProjectSlug()): string => {
	if (IS_COMMERCE_PANEL) return loginHref(href);
	if (!IS_TENANT_PANEL || !slug || typeof href !== 'string' || !href.startsWith('/')) return href;
	const cut = href.search(/[?#]/);
	const path = cut === -1 ? href : href.slice(0, cut);
	const rest = cut === -1 ? '' : href.slice(cut);
	const segments = path.split('/').filter(Boolean);
	const [first, ...more] = segments;
	if (!first || !PROJECT_PAGES.has(first)) return href;
	if (first === 'dashboard' && !more.length) return `/${slug}${rest}`;
	if (first === 't' && more.length === 1) return `/${slug}/${more[0]}${rest}`;
	if (first === 't' && more.length === 2 && more[1] === 'create') return `/${slug}/${more.join('/')}${rest}`;
	if (first === 'view' && more.length === 2) return `/${slug}/${more.join('/')}${rest}`;
	return `/${slug}/${segments.join('/')}${rest}`;
};

/** A first segment the app serves itself — a model route named like one keeps its /t/ address. */
const isOwnPage = (segment = ''): boolean => APP_PAGES.has(segment) || PROJECT_PAGES.has(segment);

/**
 * The commerce panel's / panel app's address for an app page — no project in
 * it: '/dashboard' → '/', '/t/animals' → '/animals', '/view/animals/<id>' →
 * '/animals/<id>'. src/proxy.ts serves them back (projectPagePath).
 */
export const loginHref = (href: string): string => {
	if (typeof href !== 'string' || !href.startsWith('/')) return href;
	const cut = href.search(/[?#]/);
	const path = cut === -1 ? href : href.slice(0, cut);
	const rest = cut === -1 ? '' : href.slice(cut);
	const [first, ...more] = path.split('/').filter(Boolean);
	if (first === 'dashboard' && !more.length) return `/${rest}`;
	if ((first === 't' || first === 'view') && more.length && !isOwnPage(more[0])) {
		if (first === 't' && (more.length === 1 || (more.length === 2 && more[1] === 'create'))) return `/${more.join('/')}${rest}`;
		if (first === 'view' && more.length === 2) return `/${more.join('/')}${rest}`;
	}
	return href;
};

/**
 * Mint Accounting's addresses are DiziCashier's (backend accountingNav, docs/accounting inventory § Shell). Most are a
 * books model's own route (/accounts, /sales → its table, as everywhere); these stand for another route, or for a
 * page that comes in a later work order (/soon, which says so). `/x/new` is x's add page.
 */
const ACCOUNTING_ALIASES: Record<string, string> = {
	// DiziCashier / Mint addresses → HK's routes (the backend's sidebar uses HK's, these keep either working).
	products: 'items',
	services: 'items',
	'product-categories': 'categories',
	'tax-categories': 'taxes',
	organization: 'organizations',
	'organization-info': 'organizations',
	'payments/customer': 'customerpayments',
	'payments/supplier': 'supplierpayments',
	'stock-adjustments': 'adjustments',
	'purchase-orders': 'purchaseorders',
	'purchase-returns': 'purchasereturns',
	'sale-returns': 'salereturns',
	'product-returns': 'productreturns',
	exchanges: 'saleexchanges',
	expenses: 'expensetransactions',
	incomes: 'incometransactions',
	transfers: 'transactions',
	'payment-methods': 'paymentmethods',
};
const ACCOUNTING_SOON = new Set(['traders/import']);
/** The route an older backend add button's address names (models' config.ts `button.path`). */
const OLD_ADD_ROUTES: Record<string, string> = {
	'sale-returns': 'salereturns',
	'product-return': 'productreturns',
	'product-returns': 'productreturns',
	'sale-exchanges': 'saleexchanges',
	exchanges: 'saleexchanges',
};
/** DiziCashier's product tools: their own pages, not a model's table. */
const ACCOUNTING_PAGES: Record<string, string> = {
	'items/prices': '/product-prices',
	'items/import': '/product-import',
	'items/barcode': '/product-barcodes',
	'products/prices': '/product-prices',
	// The product / service list with Show on site and variant rows (HK-23).
	items: '/product-list',
	products: '/product-list',
	// The stock list per variant and warehouse with average cost and value (HK-24).
	stocks: '/stock-list',
	// Stock Adjustment / Transfer forms, one row per product variant (HK-24).
	'adjustments/new': '/adjustment-new',
	'stock-transfers/new': '/stock-transfer-new',
	// Money screens (HK-25): Withdraw/Deposit/Transfer, Pay Expense and Incomes forms, not the generic add form.
	'accounting-settings': '/accounting-settings',
	'transactions/new': '/transaction-new',
	'transfers/new': '/transaction-new',
	'expensetransactions/new': '/expense-new',
	'expenses/new': '/expense-new',
	'incometransactions/new': '/income-new',
	'incomes/new': '/income-new',
	'products/import': '/product-import',
	'products/barcode': '/product-barcodes',
	// DiziCashier's Make Sale / Make Purchase worksheets (AC-07 / AC-09), not the stepped add form.
	'sales/new': '/sale-new',
	'purchases/new': '/purchase-new',
	// Make Quotation: the sale worksheet without payments or stock.
	'quotations/new': '/quotation-new',
	// The product / service page with its variants and opening stock (HK-08).
	'items/new': '/product-form',
	'items/add': '/product-form',
	'items/create': '/product-form',
	'services/new': '/product-form',
};

/** The app page a Mint Accounting address stands for, or null when it's an ordinary one. */
export const accountingPagePath = (segments: string[]): string | null => {
	const path = segments.join('/');
	if (ACCOUNTING_SOON.has(path)) return '/soon';
	if (ACCOUNTING_PAGES[path]) return ACCOUNTING_PAGES[path];
	// Receive Payment / Give Payment: one page each, with the customer / supplier and sale / purchase asked for in the address.
	if (path === 'customerpayments/new' || path === 'payments/customer/new') return '/receive-payment';
	if (path === 'supplierpayments/new' || path === 'payments/supplier/new') return '/give-payment';
	// Every table's /add (and /create) opens the same add page as <route>/new, not a record called "add" —
	// /quotations/add = /quotations/new; the older names (/sale-returns/add …) go to their route first.
	if (segments.length === 2 && (segments[1] === 'add' || segments[1] === 'create'))
		return accountingPagePath([OLD_ADD_ROUTES[segments[0]] || segments[0], 'new']);
	// Return sold / purchased product (HK-21): slip no, Go, pick the lines.
	if (path === 'salereturns/new') return '/sale-return-new';
	if (path === 'productreturns/new') return '/product-return-new';
	if (path === 'saleexchanges/new') return '/sale-exchange-new';
	if (path === 'purchasereturns/new') return '/purchase-return-new';
	// A trader's page (HK-22): ledger, sales / purchases, payments, products bought.
	if ((segments[0] === 'customers' || segments[0] === 'suppliers') && segments.length === 2 && /^[a-f0-9]{24}$/.test(segments[1]))
		return `/trader/${segments[0]}/${segments[1]}`;
	// DiziCashier's /reportdashboard and /report/<name>: the books' reports, not Mint's saved-report builder (AC-16).
	// A sale's or purchase's Edit opens the worksheet with it loaded (AC-07 / AC-09).
	if ((segments[0] === 'sales' || segments[0] === 'purchases') && segments[1] === 'edit' && segments.length === 3)
		return `/${segments[0] === 'sales' ? 'sale' : 'purchase'}-edit/${segments[2]}`;
	if (segments[0] === 'quotations' && segments[1] === 'edit' && segments.length === 3) return `/quotation-edit/${segments[2]}`;
	// A product's or service's Edit opens the full edit page in DiziCashier's form layout, not the drawer.
	if ((segments[0] === 'items' || segments[0] === 'products' || segments[0] === 'services') && segments[1] === 'edit' && segments.length === 3)
		return `/product-form/${segments[2]}`;
	// A sale's page is the online order's page (HK-20): items with variant / SKU / barcode, status, customer, payment, courier.
	if (segments[0] === 'sales' && segments.length === 2 && /^[a-f0-9]{24}$/.test(segments[1])) return `/sale/${segments[1]}`;
	// A sale's invoice, DiziCashier's /UI/Invoice: A4 or thermal by the books' Invoice layout setting.
	if (segments[0] === 'sales' && segments[1] === 'print' && segments.length === 3) return `/sale-print/${segments[2]}`;
	if (path === 'reports') return '/accounting-reports';
	if (segments[0] === 'reports' && segments.length === 2 && segments[1] !== 'new' && !/^[a-f0-9]{24}$/.test(segments[1]))
		return `/accounting-reports/${segments[1]}`;
	// DiziCashier's /accounts: four type tabs of group tables, not the plain table (AC-12).
	if (path === 'accounts') return '/chart-of-accounts';
	if (path === 'accounts/statement') return '/account-statement';
	// DiziCashier's /paymentmethods: the methods' table over the Mobile Bank accounts' table.
	if (path === 'payment-methods' || path === 'paymentmethods') return '/payment-method-list';
	if (ACCOUNTING_ALIASES[path]) return `/t/${ACCOUNTING_ALIASES[path]}`;
	if (segments.length === 2 && segments[1] === 'new') return `/t/${ACCOUNTING_ALIASES[segments[0]] || segments[0]}/create`;
	return null;
};

/**
 * The app page a commerce panel / panel app address stands for (loginHref's
 * reverse): '/animals' → '/t/animals', '/' → '/dashboard'. An app page's own
 * address is returned as it is.
 */
export const loginPagePath = (pathname: string): string => {
	const segments = pathname.split('/').filter(Boolean);
	if (!segments.length) return '/dashboard';
	if (IS_ACCOUNTING_PANEL) {
		const page = accountingPagePath(segments);
		if (page) return page;
	}
	return isOwnPage(segments[0]) ? pathname : projectPagePath(segments);
};

/**
 * The project this browser last worked in, as a cookie: an address that
 * doesn't name a project (/dashboard, or an older link to /model-builder) is
 * sent into it by src/proxy.ts. Set whenever a tab in a project is in front
 * (PanelGuard); cleared on leaving a project, switching organization, signing out.
 */
export const PROJECT_COOKIE = 'mint_project';

export const rememberProject = (_slug: string | null) => {
	/* one company: nothing to remember */
};

/* ------------------------------------------------------- API addresses */

/**
 * Account and organization calls go to the tenant API's root; everything else
 * — tables, the builder, the sidebar, media — is inside the current project
 * (`<api>/p/<publicSlug>/…`), mirroring the admin API's paths.
 */
const ACCOUNT_PATH = /^\/?(auth|org|projects|invitations|notifications)(\/|\?|$)/;

/** The base URL a request for `path` goes to. */
export const apiBase = (_path = ''): string => BACKEND;

/** A full API URL for `path` (relative to the admin API's root). */
export const apiUrl = (path = ''): string => {
	if (/^https?:\/\//i.test(path)) return path;
	return `${BACKEND}/${path.replace(/^\/+/, '')}`;
};

/* ------------------------------------------------------- page addresses */

/**
 * Where "Home" is. The tenant panel's / is its public landing page (sign up,
 * sign in, or on to the dashboard), so its dashboard lives at /dashboard —
 * inside a project that's /<project> (projectHref); the super-admin panel's
 * dashboard is / itself. Link and redirect home with this, never a bare '/'.
 */
export const HOME = IS_COMMERCE_PANEL ? '/' : IS_TENANT_PANEL ? '/dashboard' : '/';

/**
 * The browser tab's title for a panel page: "Customers · Acme Store · MINT" —
 * the page first, so a row of tabs reads by page; the project (or, outside one,
 * the organization) next. Empty parts and a page named like its project drop out.
 */
export const tabTitle = (...parts: (string | null | undefined)[]): string =>
	[...parts.map(p => String(p || '').trim()), APP_NAME]
		.filter((p, i, all) => p && all.indexOf(p) === i)
		.join(' · ');

/** A sidebar link as this tab should follow it: '/' is HOME, and inside a project, the project's address. */
export const homeHref = (href: string): string => projectHref(href === '/' ? HOME : href);

/**
 * A model's table page. The tenant panel serves its projects' tables at
 * /<project>/<route> (the app page /t/<route>): the two panels are one app,
 * and a project route named like one of the admin's own pages (`/invoices`,
 * `/clients`…) would otherwise open that page instead of its table.
 */
export const pagePath = (route = ''): string => {
	const r = String(route).replace(/^\/+/, '');
	return IS_TENANT_PANEL ? projectHref(`/t/${r}`) : `/${r}`;
};

/** A model's "add a record" page (CreateRecordPage): /<route>/create, in a project /<project>/<route>/create. */
export const createPath = (route = ''): string => {
	const r = String(route).replace(/^\/+/, '');
	return IS_TENANT_PANEL ? projectHref(`/t/${r}/create`) : `/${r}/create`;
};

/**
 * A record's edit page — /<project>/<route>/edit/<id> (served by app/t/[slug]/edit/[id]); where Edit goes when
 * the form is in pages (backend docs/multi-page-forms D10). `from: 'view'` returns to the record's page on save.
 */
export const editPath = (route = '', id = '', from?: 'view'): string =>
	`${pagePath(route)}/edit/${encodeURIComponent(id)}${from ? `?from=${from}` : ''}`;

/** True when Edit for this route opens an app page of its own (Mint Accounting's sale/purchase worksheet), not the drawer. */
export const hasOwnEditPage = (route = ''): boolean =>
	IS_ACCOUNTING_PANEL && !!accountingPagePath([String(route).replace(/^\/+/, ''), 'edit', '000000000000000000000000']);

/** Mint Accounting: where a sale's Print opens (/sales/print/<id>), or '' for a route that has no invoice. */
export const invoicePrintPath = (route = '', id = ''): string =>
	IS_ACCOUNTING_PANEL && String(route).replace(/^\/+/, '') === 'sales' && id ? projectHref(`/sales/print/${encodeURIComponent(id)}`) : '';

/** A model's "add multiple records" page (MultipleEntryPage): /<route>/multiple, in a project /<project>/<route>/multiple. */
export const multiplePath = (route = ''): string => {
	const r = String(route).replace(/^\/+/, '');
	return IS_TENANT_PANEL ? projectHref(`/t/${r}/multiple`) : `/${r}/multiple`;
};

/**
 * A record's rich-text field in the full-page editor (RichTextEditorPage):
 * /write/<route>/<id>/<field>, in a project /<project>/write/<route>/<id>/<field>.
 */
export const writePath = (route = '', id = '', field = ''): string =>
	projectHref(`/write/${String(route).replace(/^\/+/, '')}/${id}/${encodeURIComponent(field)}`);

/**
 * Where a table's add button set to open a page goes. The route builder saves
 * `/<route>/create`, which is the built-in add page; any other address is
 * taken as it's written (inside the project, in the tenant panel).
 */
/**
 * The add page of its own a table has (Make Quotation for quotations, the return worksheets…), or '' when it uses
 * the ordinary add form. A table's Add button, /<route>/new, /add and /create all open this one page.
 */
export const ownAddPage = (route = ''): string => {
	if (!IS_ACCOUNTING_PANEL) return '';
	const r = String(route).replace(/^\/+/, '');
	const page = accountingPagePath([r, 'new']) || '';
	// Linked by its /<route>/new address (/quotations/new), which src/proxy.ts serves as that page.
	return page && !page.startsWith('/t/') && page !== '/soon' ? `/${r}/new` : '';
};

export const addButtonHref = (href: string, route = ''): string => {
	const r = String(route).replace(/^\/+/, '');
	const own = ownAddPage(r);
	if (own) return own;
	if (!href || href.replace(/^\/+/, '') === `${r}/create`) return createPath(r);
	return projectHref(href);
};

/* ------------------------------------------------------------- guides */

/**
 * The user guides live on their own site (mint-docs, docs.mintapp.dev); the
 * app's old /user-docs addresses redirect there (next.config.mjs). /docs
 * belongs to the super-admin panel (its guides and the component library).
 * Screens shared by both panels link to a /docs guide — in the tenant panel
 * `docsPath` turns that into the user guide covering the same thing, keeping
 * the section anchor (the user guides use the same ids). In the super-admin
 * panel it changes nothing.
 */
export const DOCS_URL = (process.env.NEXT_PUBLIC_DOCS_URL || 'https://docs.mintapp.dev').replace(/\/+$/, '');

const userDocsFor = (guide: string, anchor: string): [string, string] => {
	switch (guide) {
		case '':
			return ['', ''];
		case 'builder':
			if (/^mcp/.test(anchor)) return ['connect-ai', anchor];
			if (/^features/.test(anchor)) return ['models', 'features'];
			if (/^(models|notifications)/.test(anchor)) return ['models', anchor];
			return ['pages', anchor];
		case 'sidebar-builder':
			return ['sidebar', anchor];
		case 'dashboard-builder':
			return ['dashboard', anchor];
		case 'media':
			return ['media', anchor];
		case 'pdf-templates':
			return ['pdf-templates', anchor];
		case 'two-factor':
			return ['account', anchor];
		case 'themes':
			return ['account', 'appearance'];
		default:
			return ['', ''];
	}
};

/** A guide link for this panel: `/docs/<guide>#<section>`, or its user guide in the tenant panel. */
export const docsPath = (href: string): string => {
	if (!IS_TENANT_PANEL) return href;
	const [path, anchor = ''] = href.split('#');
	const match = path.match(/^\/docs(?:\/([^/?]+))?/);
	if (!match) return href;
	const [page, section] = userDocsFor(match[1] || '', anchor);
	return `${DOCS_URL}${page ? `/${page}` : ''}${section ? `#${section}` : ''}`;
};
