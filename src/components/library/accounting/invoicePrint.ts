/**
 * A sale's invoice the way DiziCashier prints it (/UI/Invoice), read from its generated A4 PDF and its thermal page:
 *
 * - **A4 ("Normal Printer")**: logo slot top left, company name (bold 16 pt) and "Invoice" (bold 20 pt) right;
 *   "Invoice To:" + customer, address and contact left; Invoice / Date / Payment Method right; a grey-ruled table
 *   SL · Item · Quantity · Price (Tk) · Tax (Tk) · Total Amount (Tk); "Total Amount In Words" left and Sub Total /
 *   Discount / Total / Paid / Due right with a rule above Total and Due; Note; and at the foot "This is a computer
 *   generated copy…", "Prepared By- …", "Print Date: …" and "Page: 1/1".
 * - **Thermal**: DiziCashier's 288 px ticket in Roboto Mono with dashed rules (its invoice_style.css), word for word.
 *   58 mm paper gets the same ticket, narrower.
 *
 * Both are whole HTML documents for an iframe's srcDoc; the page calls the frame's print().
 */
import { num } from './productTools';

export type InvoiceLayout = 'a4' | '80mm' | '58mm';

export type InvoiceContext = {
	company: string;
	logo?: string;
	customer: { name?: string; address?: string; contactNo?: string };
	units: Map<string, string>;
	preparedBy: string;
	now?: Date;
};

const esc = (v: any) =>
	String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** 1234.5 → "1,234.50", as DiziCashier prints every amount. */
const fixed = (n: any) => num(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** A value inside a CSS string (the page-margin footer). */
const cssStr = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');
const qty = (n: any) => num(n).toFixed(2);

const pad = (n: number) => String(n).padStart(2, '0');
const slashDate = (v: any) => {
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? '' : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
/** "10-12-2026 2:39:12 PM" */
const printDate = (d: Date) => {
	const h = d.getHours() % 12 || 12;
	return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${h}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const underHundred = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const underThousand = (n: number) => {
	const h = Math.floor(n / 100);
	const r = n % 100;
	return [h ? `${ONES[h]} Hundred` : '', r ? `${h ? 'And ' : ''}${underHundred(r)}` : ''].filter(Boolean).join(' ');
};
/** Bangladeshi grouping (crore, lakh, thousand): 290 → "Two Hundred And Ninety". */
const words = (n: number): string => {
	if (n === 0) return 'Zero';
	const parts: string[] = [];
	const crore = Math.floor(n / 10000000);
	if (crore) parts.push(`${words(crore)} Crore`);
	n %= 10000000;
	const lakh = Math.floor(n / 100000);
	if (lakh) parts.push(`${underHundred(lakh)} Lakh`);
	n %= 100000;
	const thousand = Math.floor(n / 1000);
	if (thousand) parts.push(`${underHundred(thousand)} Thousand`);
	n %= 1000;
	if (n) parts.push(underThousand(n));
	return parts.join(' ');
};
/** DiziCashier's line: "Two Hundred And Ninety  Taka" (its two spaces kept). */
export const amountInWords = (amount: number) => {
	const taka = Math.floor(Math.abs(amount));
	const paisa = Math.round((Math.abs(amount) - taka) * 100);
	return `${words(taka)}  Taka${paisa ? ` And ${underHundred(paisa)} Paisa` : ''}`;
};

const lineTax = (it: any) => (num(it.quantity) * num(it.price) * num(it.taxRate)) / 100;
const lineTotal = (it: any) => num(it.total ?? num(it.quantity) * num(it.price)) + lineTax(it);
const unitOf = (it: any, ctx: InvoiceContext) => ctx.units.get(String(it.product?._id || it.product || '')) || '';
const methods = (sale: any) =>
	[...new Set(((sale.payments || []) as any[]).filter(p => num(p.amount) > 0).map(p => p.methodName || p.accountName).filter(Boolean))].join(', ');
const discountOf = (sale: any) => (sale.discountType === 'percent' ? (num(sale.subtotal) * num(sale.discount)) / 100 : num(sale.discount));

/** A4: every position is DiziCashier's, in points from the page's top left. */
export const a4Invoice = (sale: any, ctx: InvoiceContext): string => {
	const items: any[] = sale.items || [];
	const subTotal = items.reduce((s, it) => s + lineTotal(it), 0);
	const extra: [string, number][] = [
		['Round-Up', num(sale.roundUpDiscount)],
		['Shipping', num(sale.shippingCharge)],
	].filter(([, v]) => v) as [string, number][];
	const rows = items
		.map(
			(it, i) => `<tr>
	<td class="c">${i + 1}</td>
	<td>${esc(it.productName || it.product?.name || '')}</td>
	<td class="r">${qty(it.quantity)}${unitOf(it, ctx) ? ` ${esc(unitOf(it, ctx))}` : ''}</td>
	<td class="r">${fixed(it.price)}</td>
	<td class="r">${fixed(lineTax(it))}</td>
	<td class="r">${fixed(lineTotal(it))}</td>
</tr>`
		)
		.join('');
	const sum = (label: string, value: number, cls = '') =>
		`<tr class="${cls}"><td class="l">${label} (Tk):</td><td class="v">${fixed(value)}</td></tr>`;
	const c = ctx.customer;
	const stamp = printDate(ctx.now || new Date());
	return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ${esc(sale.code)}</title><style>
@page { size: A4; margin: 18pt 0 30pt 0;
  @bottom-left { content: "${cssStr(`Prepared By- ${ctx.preparedBy}`)}"; font: 8pt Helvetica, Arial, sans-serif; vertical-align: top; text-align: left; padding: 4pt 0 0 53pt; width: 252pt; }
  @bottom-center { content: "${cssStr(`Print Date: ${stamp}`)}"; font: 8pt Helvetica, Arial, sans-serif; vertical-align: top; text-align: left; padding-top: 4pt; width: 91pt; white-space: nowrap; }
  @bottom-right { content: "Page: " counter(page) "/" counter(pages); font: 10pt Helvetica, Arial, sans-serif; vertical-align: top; text-align: right; padding: 2pt 33pt 0 0; width: 143pt; } }
* { box-sizing: border-box; }
html, body { margin: 0; color: #000; background: #fff; font: 10pt Helvetica, Arial, sans-serif; }
.page { position: relative; width: 595pt; min-height: 728pt; margin: 0 auto; padding: 0 29pt 60pt 50pt; }
.head { position: relative; height: 86pt; }
.logo { position: absolute; left: 2.6pt; top: 0; width: 66pt; height: 66pt; object-fit: contain; }
.company { position: absolute; right: 0; top: 2pt; font-size: 16pt; font-weight: bold; text-align: right; max-width: 344pt; }
.title { position: absolute; right: 0; top: 66pt; font-size: 20pt; font-weight: bold; }
.info { display: flex; justify-content: space-between; align-items: flex-start; min-height: 63.6pt; padding-bottom: 4pt; }
.to { margin-left: 4.6pt; width: 247pt; line-height: 15.9pt; }
.to b { display: block; }
.meta { margin: 7pt 2pt 0 0; border-collapse: collapse; }
.meta td { padding: 0; height: 15.6pt; vertical-align: top; }
.meta .k { width: 123pt; text-align: right; font-weight: bold; padding-right: 4pt; }
.meta .v { width: 87pt; text-align: right; }
table.items { width: 512.2pt; margin-left: 3.8pt; border-collapse: collapse; }
.items th, .items td { border: 0.25pt solid #696969; padding: 0 2pt; }
.items th { height: 26.3pt; font-weight: bold; vertical-align: top; padding-top: 2pt; }
.items td { height: 19.4pt; }
.items th:nth-child(1) { width: 20.1pt; } .items th:nth-child(2) { width: 244.4pt; text-align: left; }
.items th:nth-child(3) { width: 61.6pt; } .items th:nth-child(4) { width: 65.7pt; }
.items th:nth-child(5) { width: 47.3pt; } .items th:nth-child(6) { width: 73.2pt; }
.items .c, .items th:nth-child(1) { text-align: center; } .items .r, .items th:nth-child(n+3) { text-align: right; }
.foot { display: flex; justify-content: space-between; margin-top: 9pt; margin-left: 4pt; }
.words { width: 282pt; }
.words .h { font-size: 9pt; font-weight: bold; }
.words .w { font-size: 8pt; font-weight: bold; margin-top: 3pt; }
table.sums { border-collapse: collapse; margin-right: 2pt; }
.sums td { padding: 0; height: 15.2pt; }
.sums .l { width: 111pt; text-align: right; padding-right: 4pt; }
.sums .v { width: 71pt; text-align: right; }
.sums tr.rule td { border-top: 1pt solid #000; }
.note { margin: 80pt 0 0 7pt; }
.note b { margin-right: 4pt; }
.bottom { position: fixed; left: 0; right: 0; bottom: 0; width: 595pt; margin: 0 auto; padding: 0 33pt 0 53pt; font-size: 8pt; }
.bottom .row { display: flex; align-items: baseline; margin-top: 7pt; }
.bottom .by { width: 198pt; } .bottom .at { flex: 1; } .bottom .pg { font-size: 10pt; }
@media print { .bottom .row { display: none; } }
@media screen { body { background: #e5e5e5; padding: 16px 0; } .page { background: #fff; min-height: 842pt; box-shadow: 0 1px 4px rgba(0,0,0,.2); }
  .bottom { position: absolute; } .page { padding-bottom: 80pt; } }
</style></head><body><div class="page">
<div class="head">
	${ctx.logo ? `<img class="logo" src="${esc(ctx.logo)}" alt="">` : ''}
	<div class="company">${esc(ctx.company)}</div>
	<div class="title">Invoice</div>
</div>
<div class="info">
	<div class="to"><b>Invoice To: </b>${esc(c.name)}${c.address ? `<br>${esc(c.address)}` : ''}${c.contactNo ? `<br>${esc(c.contactNo)}` : ''}</div>
	<table class="meta">
		<tr><td class="k">Invoice:</td><td class="v">${esc(sale.code)}</td></tr>
		<tr><td class="k">Date:</td><td class="v">${slashDate(sale.date)}</td></tr>
		<tr><td class="k">Payment Method:</td><td class="v">${esc(methods(sale))}</td></tr>
	</table>
</div>
<table class="items">
	<thead><tr><th>SL</th><th>Item</th><th>Quantity</th><th>Price (Tk)</th><th>Tax (Tk)</th><th>Total Amount (Tk)</th></tr></thead>
	<tbody>${rows}</tbody>
</table>
<div class="foot">
	<div class="words"><div class="h">Total Amount In Words</div><div class="w">${esc(amountInWords(num(sale.netReceivable)))}</div></div>
	<table class="sums">
		${sum('Sub Total', subTotal)}
		${sum('Discount', discountOf(sale))}
		${extra.map(([k, v]) => sum(k, v)).join('')}
		${sum('Total', num(sale.netReceivable), 'rule')}
		${sum('Paid', num(sale.paidAmount))}
		${sum('Due', num(sale.due), 'rule')}
	</table>
</div>
<div class="note"><b>Note:</b>${esc(sale.note)}</div>
<div class="bottom">
	<div>This is a computer generated copy. No signature is required from company.</div>
	<div class="row"><span class="by">Prepared By- ${esc(ctx.preparedBy)}</span><span class="at">Print Date: ${stamp}</span><span class="pg">Page: 1/1</span></div>
</div>
</div></body></html>`;
};

/** Thermal: DiziCashier's ticket markup and invoice_style.css; 58 mm narrows it. */
export const thermalInvoice = (sale: any, ctx: InvoiceContext, layout: '80mm' | '58mm'): string => {
	const narrow = layout === '58mm';
	const k = narrow ? 0.72 : 1;
	const px = (n: number) => `${Math.round(n * k)}px`;
	const c = ctx.customer;
	const items = ((sale.items || []) as any[])
		.map(
			it => `<tr>
	<td class="item">${esc(it.productName || it.product?.name || '')}</td>
	<td class="qty">${qty(it.quantity)}${unitOf(it, ctx) ? ` ${esc(unitOf(it, ctx))}` : ''}</td>
	<td class="price">${fixed(it.price)}</td>
	<td class="total">${fixed(num(it.total ?? num(it.quantity) * num(it.price)))}</td>
</tr>`
		)
		.join('');
	const stat = (label: string, value: number) => `<tr><td class="description">${label}:</td><td class="stat">${fixed(value)}</td></tr>`;
	const extra: [string, number][] = (
		[
			['Round-Up', num(sale.roundUpDiscount)],
			['Shipping', num(sale.shippingCharge)],
		] as [string, number][]
	).filter(([, v]) => v);
	const hr = '<hr style="border-top: dashed 1px;" />';
	return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Receipt</title>
<link href="https://fonts.googleapis.com/css?family=Roboto+Mono&display=swap" rel="stylesheet">
<style>
* { font-size: ${narrow ? '11px' : '14px'}; font-family: 'Roboto Mono', monospace; font-weight: 400; font-style: normal; }
td, th, tr, table { border-collapse: collapse; }
td.item { width: ${px(100)}; max-width: ${px(100)}; text-align: left; }
td.qty { width: ${px(40)}; max-width: ${px(40)}; text-align: right; word-break: break-all; }
td.price { width: ${px(60)}; max-width: ${px(60)}; text-align: right; word-break: break-all; }
td.total { width: ${px(80)}; max-width: ${px(80)}; text-align: right; word-break: break-all; }
.centered { text-align: center; align-content: center; }
.description { text-align: right; width: ${px(180)}; max-width: ${px(180)}; }
.stat { text-align: right; width: ${px(100)}; max-width: ${px(100)}; display: inline-block; }
.ticket { width: ${px(288)}; max-width: ${px(288)}; }
@media print { .hidden-print, .hidden-print * { display: none !important; } @page { margin: 0; } }
</style></head><body>
<div class="ticket">
	<p class="centered">${esc(ctx.company)}<br />Invoice</p>
	<table><tbody>
		<tr><td>Invoice No: ${esc(sale.code)}</td></tr>
		<tr><td>Date: ${slashDate(sale.date)}</td></tr>
		<tr><td>Customer: ${esc(c.name)}</td></tr>
		<tr><td>Address: ${esc(c.address)}</td></tr>
		<tr><td>Contact No: ${esc(c.contactNo)}</td></tr>
	</tbody></table>
	${hr}
	<table><tbody><tr><td class="item">Item</td><td class="qty">Qty</td><td class="price">Price</td><td class="total">Total</td></tr></tbody></table>
	${hr}
	<table><tbody>${items}</tbody></table>
	${hr}
	<table><tbody>
		${stat('Sub Total', num(sale.subtotal))}
		${stat('Total Tax', num(sale.taxAmount))}
		${stat('Discount', discountOf(sale))}
		${extra.map(([l, v]) => stat(l, v)).join('')}
	</tbody></table>
	${hr}
	<table><tbody>${stat('Total', num(sale.netReceivable))}${stat('Paid', num(sale.paidAmount))}</tbody></table>
	${hr}
	<table><tbody>${stat('Due', num(sale.due))}</tbody></table>
	<p class="left">Note: ${esc(sale.note)}</p>
	<p id="date">${esc(String(ctx.now || new Date()))}</p>
	<p class="centered">This is a computer generated copy. No signature is required from company.</p>
</div>
</body></html>`;
};

export const invoiceHtml = (sale: any, ctx: InvoiceContext, layout: InvoiceLayout) =>
	layout === 'a4' ? a4Invoice(sale, ctx) : thermalInvoice(sale, ctx, layout);


/** An HK sale (Order) in the shape the three layouts read: its lines, totals and payments under DiziCashier's words. */
export const toPrintSale = (o: any) => {
	const items = ((o?.items || []) as any[]).map(it => {
		const quantity = num(it.qty);
		const price = num(it.unitPrice);
		return {
			product: String(it._id?._id || it._id || ''),
			productName: it.variantName ? `${it.name} — ${it.variantName}` : it.name,
			quantity,
			price,
			taxRate: price ? (num(it.unitVat) / price) * 100 : 0,
			total: num(it.totalPrice ?? quantity * price),
		};
	});
	const taxAmount = items.reduce((s, it) => s + (it.quantity * it.price * it.taxRate) / 100, 0);
	return {
		...o,
		code: o?.invoice,
		date: o?.orderDate,
		contactNo: o?.phone,
		subtotal: num(o?.subTotal),
		taxAmount,
		netReceivable: num(o?.total),
		due: num(o?.dueAmount),
		items,
	};
};
