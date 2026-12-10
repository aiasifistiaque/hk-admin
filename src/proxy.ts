import { NextRequest, NextResponse } from 'next/server';
import { commerceHiddenPath, loginHref, loginPagePath, projectPagePath } from './components/library/config/lib/constants/panel';

/**
 * The panel's addresses carry no project (HK Lifestyle is one company): / is the dashboard, /sales a model's table,
 * /sales/<id> a record. They are served by the app pages they stand for (a rewrite — the address stays as it is):
 * /items → /t/items, /items/<id> → /view/items/<id>, /reports/<key> → /accounting-reports/<key>, /sales/new → /sale-new.
 */

/** The pages the addresses below are about: not Next's own files, the API proxy, or files. */
const PAGE = /^\/(?!_next\/|api\/|.*\..*)/;

export async function proxy(req: NextRequest) {
	if (!PAGE.test(req.nextUrl.pathname)) return NextResponse.next();

	const segments = req.nextUrl.pathname.split('/').filter(Boolean);
	const first = segments[0] || '';
	const page = loginPagePath(req.nextUrl.pathname);

	// Pages that don't exist in this panel (and /dashboard on its own) go home.
	if (commerceHiddenPath(page) || (first === 'dashboard' && segments.length === 1)) {
		const url = req.nextUrl.clone();
		url.pathname = first === 'auth' ? '/auth/login' : '/';
		url.search = '';
		return NextResponse.redirect(url);
	}
	// / stays the sign-in check (CommerceHome renders the dashboard); an app page's own address is served as it is.
	if (!first || page === req.nextUrl.pathname) return NextResponse.next();
	const url = req.nextUrl.clone();
	url.pathname = page;
	return NextResponse.rewrite(url);
}

export const config = {
	// Pages: not Next's own files, the API proxy, or anything with an extension.
	matcher: ['/((?!_next/|api/|.*\\..*).*)'],
};
