import { apiUrl } from '../config/lib/constants/panel';
import { TOKEN_NAME } from '../config/lib/constants/constants';

/**
 * Invoices and receipts are PDFs the backend makes (PLAN_V2 D12, `GET /api/accounting/pdf/:kind/:id?size=a4|80|58`).
 * Every Print button opens one in a new tab (the browser's PDF viewer prints it). The route needs the sign-in header,
 * so the file is fetched with it and shown from a blob address.
 *
 * kind: sale, purchase, quotation, sale-return, purchase-return, exchange, order, receipt, po.
 */
export type PdfKind = 'sale' | 'purchase' | 'quotation' | 'sale-return' | 'purchase-return' | 'exchange' | 'order' | 'receipt' | 'po';
export type PdfSize = 'a4' | '80' | '58';

export const pdfApiPath = (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}) => {
	const q = new URLSearchParams();
	if (opts.size) q.set('size', opts.size);
	if (opts.price === false) q.set('price', '0');
	const query = q.toString();
	return `accounting/pdf/${kind}/${encodeURIComponent(id)}${query ? `?${query}` : ''}`;
};

/** The PDF as a blob address. Throws with the server's message when it can't be made. */
export const fetchPdf = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<string> => {
	const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_NAME) : '';
	const res = await fetch(apiUrl(pdfApiPath(kind, id, opts)), { headers: token ? { authorization: token } : {} });
	if (!res.ok) {
		let message = `The PDF could not be made (${res.status}).`;
		try {
			message = (await res.json())?.message || message;
		} catch {}
		throw new Error(message);
	}
	return URL.createObjectURL(await res.blob());
};

/**
 * Opens the PDF in a new tab. The tab is opened first (a click's own moment, so the browser allows it) and pointed at
 * the file when it arrives; on a failure the tab is closed and the message thrown.
 */
export const openPdf = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<void> => {
	const tab = typeof window !== 'undefined' ? window.open('', '_blank') : null;
	try {
		const url = await fetchPdf(kind, id, opts);
		if (tab) tab.location.href = url;
		else window.open(url, '_blank');
	} catch (e) {
		tab?.close();
		throw e;
	}
};
