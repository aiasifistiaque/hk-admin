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

/** The PDF as a blob address plus the server's file name. Throws with the server's message when it can't be made. */
const fetchPdfFile = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<{ url: string; filename: string }> => {
	const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_NAME) : '';
	const res = await fetch(apiUrl(pdfApiPath(kind, id, opts)), { headers: token ? { authorization: token } : {} });
	if (!res.ok) {
		let message = `The PDF could not be made (${res.status}).`;
		try {
			message = (await res.json())?.message || message;
		} catch {}
		throw new Error(message);
	}
	const disposition = res.headers.get('content-disposition') || '';
	const filename = decodeURIComponent(disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1] || `${kind}-${id}.pdf`);
	return { url: URL.createObjectURL(await res.blob()), filename };
};

/** The PDF as a blob address. Throws with the server's message when it can't be made. */
export const fetchPdf = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<string> => (await fetchPdfFile(kind, id, opts)).url;

/** Saves the PDF to the computer under the server's file name (Download Receipt). */
export const savePdf = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<void> => {
	const { url, filename } = await fetchPdfFile(kind, id, opts);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/** Opens the browser's print dialog on the PDF straight away, from a hidden frame on this page (Print Receipt). */
export const printPdf = async (kind: PdfKind, id: string, opts: { size?: PdfSize; price?: boolean } = {}): Promise<void> => {
	const { url } = await fetchPdfFile(kind, id, opts);
	const frame = document.createElement('iframe');
	frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
	frame.src = url;
	frame.onload = () => {
		try {
			frame.contentWindow?.focus();
			frame.contentWindow?.print();
		} catch {
			// A browser that won't print a PDF from a frame: show it in a tab, where its own Print works.
			window.open(url, '_blank');
		}
	};
	document.body.appendChild(frame);
	setTimeout(() => {
		frame.remove();
		URL.revokeObjectURL(url);
	}, 10 * 60_000);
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
