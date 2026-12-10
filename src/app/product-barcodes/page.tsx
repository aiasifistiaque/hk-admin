'use client';

import { FC, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Checkbox, Flex, IconButton, Input, Spinner, Table, Text } from '@chakra-ui/react';
import { Barcode, Printer, Trash2 } from 'lucide-react';
import JsBarcode from 'jsbarcode';
import { Dialog, DialogBody, DialogCloseButton, DialogFooter, DialogHeader, DiscardButton, Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { styles } from '@/components/library/config';
import { useGetAllQuery, useLazyGetAllQuery } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { idOf, money, num, rateMap, rateOf } from '@/components/library/accounting/productTools';

/**
 * Mint Accounting's Print Barcode/ Serial No, DiziCashier's /barcode in Mint's look, its rules kept:
 * - "Go" loads a purchase by its slip no: the list is replaced by that purchase's lines that have a barcode, each with
 *   its purchased quantity.
 * - Every row is its own "Search Product" box. A product without a barcode is refused ("Items has no barcode.");
 *   a picked one gets quantity 1, a new empty row and the cursor moves on. A search that exactly matches one
 *   product's name or barcode picks it by itself, so a barcode scanner fills the rows.
 * - Printers: a sheet of A4 (5 columns of 38.1 mm, filled down each column first) or a label printer's roll
 *   (one label per page, the page the label's size).
 * - Each label: company (optional), product name, the bars, the code, then "Price: ৳ 250" (optional) followed by
 *   "(incl. VAT)" or "+(VAT)" when the product is taxed. The thin labels (41×10, 81×12) put the bars at the left and
 *   the words at the right.
 * - Preview shows the labels as they print, rows with no quantity are skipped, and Print sends them.
 * The labels themselves are paper, so they use plain black on white.
 */

type Printer = { value: string; label: string; w: number; h: number; sheet?: boolean };

/** DiziCashier's printers, their names as DiziCashier writes them. Sizes in mm; A4's labels are 38.1 mm wide. */
const PRINTERS: Printer[] = [
	{ value: 'A4', label: 'Regular Printer (A4)', w: 38.1, h: 25, sheet: true },
	{ value: 'Label-38X25', label: 'Label Printer(38mm*25mm)', w: 38, h: 25 },
	{ value: 'Label-40X25', label: 'Label Printer(40mm*25mm)', w: 40, h: 25 },
	{ value: 'Label-40X30', label: 'Label Printer(40mm*30mm)', w: 40, h: 30 },
	{ value: 'Label-41X10', label: 'Label Printer(41mm*10mm)', w: 41, h: 10 },
	{ value: 'Label-45X35', label: 'Label Printer(45mm*35mm)', w: 45, h: 35 },
	{ value: 'Label-52X37', label: 'Label Printer(52mm*37mm)', w: 52, h: 37 },
	{ value: 'Label-57X32', label: 'Label Printer(57mm*32mm)', w: 57, h: 32 },
	{ value: 'Label-81X12', label: 'Label Printer(81mm*12mm)', w: 81, h: 12 },
];

type Line = { key: string; product: any | null; quantity: string };

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '36px', borderBottomWidth: 0 } };
const MAX_LABELS = 2000;

const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** The code a label prints: the product's barcode (DiziCashier prints only products that have one). */
const codeOf = (p: any) => String(p?.barcode || '').trim();

/** A Code 128 barcode as an SVG string that fills its box (bars only: the code is printed under it as text). */
const barcodeSvg = (value: string) => {
	if (typeof document === 'undefined' || !value) return '';
	try {
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		JsBarcode(svg, value, { format: 'CODE128', width: 2, height: 60, margin: 0, displayValue: false, background: '#ffffff', lineColor: '#000000' });
		const w = svg.getAttribute('width');
		const h = svg.getAttribute('height');
		svg.setAttribute('viewBox', `0 0 ${parseFloat(w || '0')} ${parseFloat(h || '0')}`);
		svg.setAttribute('preserveAspectRatio', 'none');
		svg.removeAttribute('width');
		svg.removeAttribute('height');
		svg.removeAttribute('style');
		return svg.outerHTML;
	} catch {
		return '';
	}
};

/** DiziCashier's price line: the selling price, and whether the tax is in it or comes on top. */
const priceText = (p: any, currency: string, rates: Map<string, number>) => {
	const taxed = rateOf(p, 'selling', rates) > 0;
	return `Price: ${currency} ${money(p?.sellingPrice)}${taxed ? (p?.taxInclusive ? ' (incl. VAT)' : ' +(VAT)') : ''}`;
};

const A4_COLUMNS = 5;
const A4_USABLE_MM = 290.8; // 297 mm less DiziCashier's 3 mm top and bottom margins

/** A4 label height: name, bars and code, plus a line each for the company and the price. */
const sheetLabelHeight = (withCompany: boolean, withPrice: boolean) => 16.2 + (withCompany ? 3.85 : 0) + (withPrice ? 3.85 : 0);

/** The printable page: labels laid out for the chosen printer, one source for both Preview and Print. */
const labelsHtml = (
	lines: Line[],
	printer: Printer,
	opts: { company: string; withCompany: boolean; withPrice: boolean; currency: string; rates: Map<string, number> }
) => {
	const { sheet } = printer;
	const thin = !sheet && printer.h <= 12;
	const company = opts.withCompany && opts.company ? esc(opts.company) : '';
	const svgs = new Map<string, string>();
	const labels: string[] = [];
	for (const l of lines) {
		const code = codeOf(l.product);
		if (!svgs.has(code)) svgs.set(code, barcodeSvg(code));
		const price = opts.withPrice ? `<div class="pr">${esc(priceText(l.product, opts.currency, opts.rates))}</div>` : '';
		const name = `<div class="nm">${esc(l.product.name)}</div>`;
		const co = company ? `<div class="co">${company}</div>` : '';
		const one = thin
			? `<div class="label thin"><div class="left"><div class="bars">${svgs.get(code)}</div><div class="cd">${esc(code)}</div></div><div class="right">${name}${price}${co}</div></div>`
			: `<div class="label">${co}${name}<div class="bars">${svgs.get(code)}</div><div class="cd">${esc(code)}</div>${price}</div>`;
		for (let i = 0; i < Math.min(num(l.quantity), MAX_LABELS); i++) labels.push(one);
	}

	let body = '';
	let page = '';
	let size = '';
	if (sheet) {
		const h = sheetLabelHeight(!!company, opts.withPrice);
		const rows = Math.max(1, Math.floor(A4_USABLE_MM / h));
		const per = rows * A4_COLUMNS;
		const pages: string[] = [];
		for (let i = 0; i < labels.length; i += per) pages.push(`<div class="sheet">${labels.slice(i, i + per).join('')}</div>`);
		body = pages.join('');
		page = '@page { size: A4; margin: 3.05mm 0 3.05mm 9.78mm; }';
		size = `.sheet { display: grid; grid-auto-flow: column; grid-template-rows: repeat(${rows}, ${h}mm); grid-template-columns: repeat(${A4_COLUMNS}, 38.1mm); align-content: start; break-after: page; page-break-after: always; }
.sheet:last-child { break-after: auto; page-break-after: auto; }
.label { width: 38.1mm; height: ${h}mm; padding: 0.7mm 0.7mm; justify-content: flex-start; }
.label .bars { width: 28mm; height: 4.7mm; flex: none; }
.co, .pr { font-size: 8pt; } .nm, .cd { font-size: 6pt; }
@media screen { .sheet { width: 210mm; min-height: 297mm; padding: 3.05mm 0 3.05mm 9.78mm; margin: 0 auto 16px; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25); } .label { outline: 0.2mm dashed #ccc; outline-offset: -0.2mm; } }`;
	} else {
		const { w, h } = printer;
		body = `<div class="roll">${labels.join('')}</div>`;
		page = `@page { size: ${w}mm ${h}mm; margin: 0; }`;
		size = `.label { width: ${w}mm; height: ${h}mm; break-after: page; page-break-after: always; justify-content: center; padding: 0.8mm 1mm; }
.label:last-child { break-after: auto; page-break-after: auto; }
.label .bars { width: 78%; height: ${Math.max(5, h - 20) }mm; flex: none; }
.co, .cd { font-size: 8pt; } .nm, .pr { font-size: 7pt; }
.thin { flex-direction: row; align-items: center; gap: 1mm; padding: 0.5mm 0.8mm; }
.thin .left { width: ${w > 60 ? 31 : 40}%; height: 100%; display: flex; flex-direction: column; justify-content: center; }
.thin .left .bars { width: 100%; height: auto; flex: 1; min-height: 0; }
.thin .cd { font-size: 7pt; }
.thin .right { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: ${h > 10 ? 1 : 0.4}mm; }
.thin .nm, .thin .co { font-size: 5pt; -webkit-line-clamp: 1; } .thin .pr { font-size: ${w > 60 ? 8 : 6}pt; }
@media screen { .roll { display: flex; flex-wrap: wrap; gap: 12px; } .label { background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25); } }`;
	}
	return `<!doctype html><html><head><meta charset="utf-8"><style>
${page}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fff; color: #000; font-family: Helvetica, Arial, sans-serif; }
.label { display: flex; flex-direction: column; align-items: center; overflow: hidden; text-align: center; line-height: 1.2; }
.bars { display: flex; margin: 0.4mm 0 0.2mm; }
.bars svg { width: 100%; height: 100%; }
.co, .nm, .cd { font-weight: 700; }
.co, .nm { max-width: 100%; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; word-break: break-word; }
.co { -webkit-line-clamp: 1; }
.pr { white-space: nowrap; }
${size}
@media screen { body { background: #e5e5e5; padding: 16px; } }
</style></head><body>${body}</body></html>`;
};

let seq = 0;
const newLine = (product: any = null, quantity = ''): Line => ({ key: `l${++seq}`, product, quantity });

/**
 * One row's "Search Product" box (DiziCashier's autocomplete): name or barcode, a short list to pick from; a search
 * that exactly matches one product's name or barcode picks it by itself (a barcode scanner types and presses Enter).
 */
const ProductSearch: FC<{ row: number; picked: any; onPick: (p: any) => boolean }> = ({ row, picked, onPick }) => {
	const [text, setText] = useState(picked?.name || '');
	const [q, setQ] = useState('');
	const [open, setOpen] = useState(false);
	useEffect(() => setText(picked?.name || ''), [picked?._id]);
	useEffect(() => {
		const t = setTimeout(() => setQ(text.trim() === (picked?.name || '') ? '' : text.trim()), 250);
		return () => clearTimeout(t);
	}, [text, picked?.name]);
	const byName = useGetAllQuery({ path: 'products', search: q, limit: 10, sort: 'name', filters: { kind: 'product' } }, { skip: !q });
	const byCode = useGetAllQuery({ path: 'products', limit: 2, filters: { kind: 'product', barcode: q } }, { skip: !q });
	const found: any[] = useMemo(() => {
		if (!q) return [];
		const out = new Map<string, any>();
		for (const p of [...(byCode.data?.doc || []), ...(byName.data?.doc || [])]) out.set(String(p._id), p);
		return [...out.values()];
	}, [q, byName.data, byCode.data]);
	const fetching = byName.isFetching || byCode.isFetching;
	const pick = (p: any) => {
		const ok = onPick(p);
		setText(ok ? p.name : picked?.name || '');
		setQ('');
		setOpen(false);
	};
	// DiziCashier: one result whose name or barcode is exactly what was typed is picked straight away.
	useEffect(() => {
		if (!q || fetching) return;
		const low = q.toLowerCase();
		const exact = found.filter(p => String(p.name || '').toLowerCase() === low || codeOf(p).toLowerCase() === low);
		if (exact.length === 1 && (found.length === 1 || codeOf(exact[0]).toLowerCase() === low)) pick(exact[0]);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [q, fetching, found]);
	return (
		<Box
			position='relative'
			w='full'>
			<Input
				size='sm'
				data-barcode-row={row}
				placeholder='Search Product'
				value={text}
				onChange={e => {
					setText(e.target.value);
					setOpen(true);
				}}
				onFocus={() => setOpen(true)}
				onBlur={() => setTimeout(() => setOpen(false), 150)}
				onKeyDown={e => {
					if (e.key === 'Enter' && found[0]) pick(found[0]);
				}}
			/>
			{open && q && (
				<Box
					position='absolute'
					zIndex={10}
					top='calc(100% + 4px)'
					left={0}
					right={0}
					bg='bg.panel'
					borderWidth='1px'
					borderColor='border'
					borderRadius='md'
					boxShadow='md'
					maxH='260px'
					overflowY='auto'>
					{fetching && !found.length ? (
						<Flex
							p={3}
							justify='center'>
							<Spinner size='sm' />
						</Flex>
					) : !found.length ? (
						<Text
							p={3}
							fontSize='sm'
							color='fg.muted'>
							No product matches “{q}”.
						</Text>
					) : (
						found.map(p => (
							<Box
								key={p._id}
								as='button'
								display='block'
								w='full'
								textAlign='left'
								px={3}
								py={2}
								_hover={{ bg: 'bg.muted' }}
								onMouseDown={e => e.preventDefault()}
								onClick={() => pick(p)}>
								<Text fontSize='sm'>{p.name}</Text>
								<Text
									fontSize='xs'
									color='fg.muted'>
									{codeOf(p) ? `Barcode: ${codeOf(p)}` : 'No barcode'}
								</Text>
							</Box>
						))
					)}
				</Box>
			)}
		</Box>
	);
};

const Card: FC<{ children: any }> = ({ children }) => (
	<Box
		borderWidth='1px'
		borderColor='border.muted'
		borderRadius='md'
		p={4}>
		{children}
	</Box>
);

const ProductBarcodesPage: FC = () => {
	const [slip, setSlip] = useState('');
	const [loadingSlip, setLoadingSlip] = useState(false);
	const [printerKey, setPrinterKey] = useState('A4');
	// DiziCashier starts with both ticked.
	const [withCompany, setWithCompany] = useState(true);
	const [withPrice, setWithPrice] = useState(true);
	const [lines, setLines] = useState<Line[]>(() => [newLine()]);
	const [preview, setPreview] = useState('');
	const frame = useRef<HTMLIFrameElement>(null);

	const [findPurchases] = useLazyGetAllQuery();
	const [findProducts] = useLazyGetAllQuery();
	const taxes = useGetAllQuery({ path: 'tax-categories', limit: 1000 });
	const { data: settings } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const { data: org } = useGetAllQuery({ path: 'organization-info', limit: 1 });
	const currency = settings?.doc?.[0]?.currency || '৳';
	const company = org?.doc?.[0]?.name || org?.name || '';
	const rates = useMemo(() => rateMap(taxes.data?.doc), [taxes.data]);
	const printer = PRINTERS.find(p => p.value === printerKey) || PRINTERS[0];

	/** Rows always end with an empty one to search in. */
	const withBlank = (ls: Line[]) => (ls.length && !ls[ls.length - 1].product ? ls : [...ls, newLine()]);

	const focusRow = (i: number) =>
		setTimeout(() => (document.querySelector(`[data-barcode-row="${i}"]`) as HTMLInputElement | null)?.focus(), 50);

	/** DiziCashier's updateProductInfo: refuse a product without a barcode, else quantity 1 and on to the next row. */
	const pickAt = (key: string, p: any) => {
		if (!codeOf(p)) {
			toaster.create({ title: 'Items has no barcode.', type: 'warning' });
			return false;
		}
		const at = lines.findIndex(l => l.key === key);
		setLines(ls => withBlank(ls.map(l => (l.key === key ? { ...l, product: p, quantity: '1' } : l))));
		focusRow(at + 1);
		return true;
	};

	const removeAt = (key: string) => setLines(ls => withBlank(ls.filter(l => l.key !== key)));

	const loadSlip = async () => {
		const code = slip.trim();
		if (!code) return;
		setLoadingSlip(true);
		try {
			const res: any = await findPurchases({ path: 'purchases', limit: 1, filters: { code } });
			const purchase = res?.data?.doc?.[0];
			if (!purchase) {
				toaster.create({ title: 'No purchase with that slip no', description: `Nothing found for “${code}”.`, type: 'error' });
				return;
			}
			const items: any[] = (purchase.items || []).filter((it: any) => idOf(it.product));
			const ids = [...new Set(items.map(it => idOf(it.product)))];
			const pr: any = ids.length ? await findProducts({ path: 'products', limit: ids.length, filters: { _id_in: ids.join(',') } }) : null;
			const byId = new Map<string, any>((pr?.data?.doc || []).map((p: any) => [String(p._id), p]));
			// Each purchase line that has a barcode, with its purchased quantity (DiziCashier's loadPurchaseItems).
			const loaded = items.filter(it => codeOf(byId.get(idOf(it.product)))).map(it => newLine(byId.get(idOf(it.product)), String(num(it.quantity))));
			setLines(withBlank(loaded));
			if (!loaded.length) toaster.create({ title: 'Items has no barcode.', description: `None of ${purchase.code || code}’s products has a barcode.`, type: 'warning' });
		} finally {
			setLoadingSlip(false);
		}
	};

	const ready = lines.filter(l => l.product && codeOf(l.product) && num(l.quantity) > 0);
	const count = ready.reduce((s, l) => s + Math.min(num(l.quantity), MAX_LABELS), 0);

	const openPreview = () => {
		if (!ready.length) {
			toaster.create({ title: 'No items added in list.', type: 'warning' });
			return;
		}
		setPreview(labelsHtml(ready, printer, { company, withCompany, withPrice, currency, rates }));
	};

	return (
		<Layout
			title='Print Barcode/ Serial No'
			path='products/barcode'>
			<Flex
				direction='column'
				gap={5}
				pb={10}
				maxW='960px'>
				<Card>
					<Flex
						gap={3}
						align='center'
						maxW='420px'>
						<Input
							size='sm'
							placeholder='Purchase Slip No'
							value={slip}
							onChange={e => setSlip(e.target.value)}
							onKeyDown={e => e.key === 'Enter' && loadSlip()}
						/>
						<Button
							size='sm'
							loading={loadingSlip}
							disabled={!slip.trim()}
							onClick={loadSlip}>
							Go
						</Button>
					</Flex>
				</Card>

				<Card>
					<Flex
						align='center'
						gap={4}
						wrap='wrap'>
						<Text
							fontSize='sm'
							fontWeight='600'
							minW='120px'>
							Select Printer
						</Text>
						<Box
							flex='1'
							minW='240px'>
							<Dropdown
								size='sm'
								value={printerKey}
								onChange={setPrinterKey}
								items={PRINTERS.map(p => ({ value: p.value, label: p.label }))}
							/>
						</Box>
					</Flex>
				</Card>

				<Flex
					direction='column'
					gap={3}>
					<Checkbox.Root
						size='sm'
						checked={withCompany}
						onCheckedChange={e => setWithCompany(!!e.checked)}>
						<Checkbox.HiddenInput />
						<Checkbox.Control />
						<Checkbox.Label>Include company's name?</Checkbox.Label>
					</Checkbox.Root>
					<Checkbox.Root
						size='sm'
						checked={withPrice}
						onCheckedChange={e => setWithPrice(!!e.checked)}>
						<Checkbox.HiddenInput />
						<Checkbox.Control />
						<Checkbox.Label>Include items price?</Checkbox.Label>
					</Checkbox.Root>
				</Flex>

				<Table.Root size='sm'>
					<Table.Header>
						<Table.Row
							bg='accent.solid'
							css={HEAD_CSS}>
							<Table.ColumnHeader w='40px' />
							<Table.ColumnHeader>Product</Table.ColumnHeader>
							<Table.ColumnHeader
								w='120px'
								textAlign='right'>
								Quantity
							</Table.ColumnHeader>
							<Table.ColumnHeader
								w='70px'
								textAlign='center'>
								Action
							</Table.ColumnHeader>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{lines.map((l, i) => (
							<Table.Row key={l.key}>
								<Table.Cell color='fg.muted'>{i + 1}.</Table.Cell>
								<Table.Cell>
									<ProductSearch
										row={i}
										picked={l.product}
										onPick={p => pickAt(l.key, p)}
									/>
									{l.product && (
										<Text
											fontSize='xs'
											color='fg.muted'
											mt={1}>
											Barcode: {codeOf(l.product)}
										</Text>
									)}
								</Table.Cell>
								<Table.Cell>
									<Input
										size='sm'
										type='number'
										min={0}
										textAlign='right'
										aria-label={`Labels of row ${i + 1}`}
										value={l.quantity}
										disabled={!l.product}
										onChange={e => setLines(ls => ls.map(x => (x.key === l.key ? { ...x, quantity: e.target.value } : x)))}
									/>
								</Table.Cell>
								<Table.Cell textAlign='center'>
									<IconButton
										size='xs'
										variant='ghost'
										colorPalette='red'
										aria-label={`Remove row ${i + 1}`}
										title='Remove'
										disabled={!l.product && lines.length === 1}
										onClick={() => removeAt(l.key)}>
										<Trash2 />
									</IconButton>
								</Table.Cell>
							</Table.Row>
						))}
					</Table.Body>
				</Table.Root>

				<Flex
					align='center'
					gap={4}>
					<Button
						size='sm'
						onClick={openPreview}>
						Preview
					</Button>
					{count > 0 && (
						<Text
							fontSize='sm'
							color='fg.muted'>
							{count} label{count === 1 ? '' : 's'}
						</Text>
					)}
				</Flex>
			</Flex>

			<Dialog
				isOpen={!!preview}
				onClose={() => setPreview('')}
				size='xl'>
				<DialogHeader
					divider
					icon={<Barcode size={17} strokeWidth={1.75} />}
					description={`${printer.label} · ${count} label${count === 1 ? '' : 's'}`}>
					Preview
				</DialogHeader>
				<DialogCloseButton />
				<DialogBody>
					<Box
						as='iframe'
						ref={frame as any}
						title='Barcode labels'
						{...({ srcDoc: preview } as any)}
						w='full'
						h='65vh'
						borderWidth='1px'
						borderColor='border.muted'
						borderRadius='md'
					/>
				</DialogBody>
				<DialogFooter>
					<DiscardButton onClick={() => setPreview('')}>Close</DiscardButton>
					<Button
						{...(styles.MODAL_BUTTON as any)}
						onClick={() => frame.current?.contentWindow?.print()}>
						<Printer size={14} /> Print
					</Button>
				</DialogFooter>
			</Dialog>
		</Layout>
	);
};

export default ProductBarcodesPage;
