'use client';

import { FC, useMemo, useRef, useState } from 'react';
import { Box, Button, Flex, IconButton, Input, Table, Text } from '@chakra-ui/react';
import { Download, FileUp, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Layout } from '@/components/library';
import { useGetAllQuery, usePostMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { money, num, round2 } from '@/components/library/accounting/productTools';

/**
 * Mint Accounting's Import Products (DiziCashier's /importitems): Download Template gives an Excel sheet; fill it and
 * choose it, and its rows show in the table below, every cell still editable (a row can be dropped). Save makes the
 * products one by one — each through the books, so an initial quantity becomes opening stock — creating any category,
 * unit or tax rate the sheet names that the books don't have yet. Rows that fail stay, with the reason. DiziCashier's
 * own template is read too, so a shop moving over can bring its sheet as it is.
 */

type Row = {
	key: string;
	name: string;
	category: string;
	unitName: string;
	unitSymbol: string;
	tax: string;
	inclusive: boolean;
	buyingPrice: string;
	sellingPrice: string;
	quantity: string;
	date: string;
	minStock: string;
	barcode: string;
	description: string;
	error?: string;
};

type Field = Exclude<keyof Row, 'key' | 'error' | 'inclusive'> | 'inclusive';

/** Header → field. Both Mint's template and DiziCashier's ("EstimateSellingingPrice" and all). */
const HEADERS: Record<string, Field> = {
	productname: 'name',
	name: 'name',
	product: 'name',
	category: 'category',
	categoryname: 'category',
	unit: 'unitName',
	unitname: 'unitName',
	measurementunit: 'unitName',
	unitsymbol: 'unitSymbol',
	symbol: 'unitSymbol',
	tax: 'tax',
	taxpercentage: 'tax',
	vat: 'tax',
	pricesincludetax: 'inclusive',
	pricesincludetaxyesno: 'inclusive',
	istaxinclusive: 'inclusive',
	taxinclusive: 'inclusive',
	buyingprice: 'buyingPrice',
	estimatebuyingprice: 'buyingPrice',
	sellingprice: 'sellingPrice',
	estimatesellingprice: 'sellingPrice',
	estimatesellingingprice: 'sellingPrice',
	initialquantity: 'quantity',
	initialstockquantity: 'quantity',
	openingquantity: 'quantity',
	asofdate: 'date',
	openingbalancedate: 'date',
	openingdate: 'date',
	minimumstockquantity: 'minStock',
	minimumstock: 'minStock',
	minstock: 'minStock',
	barcode: 'barcode',
	description: 'description',
};

const TEMPLATE_HEAD = [
	'Product Name',
	'Category',
	'Unit Name',
	'Unit Symbol',
	'Tax %',
	'Prices Include Tax (Yes/No)',
	'Buying Price',
	'Selling Price',
	'Initial Quantity',
	'As Of Date',
	'Minimum Stock Quantity',
	'Barcode',
	'Description',
];
const TEMPLATE_ROWS = [
	['Item 1', 'Book', 'Piece', 'pcs.', 0, 'No', 100, 200, 5, '2026-01-01', 5, '', ''],
	['Item 2', 'Book', 'Piece', 'pcs.', 5, 'Yes', 200, 300, 10, '2026-01-01', 2, '', ''],
];

const norm = (s: any) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const yes = (v: any) => v === true || /^(y|yes|true|1)$/i.test(String(v ?? '').trim());

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** A cell as a yyyy-mm-dd day: a Date, an Excel day number (44889), or text a Date can read. */
const toDay = (v: any): string => {
	if (v == null || v === '') return '';
	if (v instanceof Date) return isNaN(v.getTime()) ? '' : isoDay(v);
	if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(String(v).trim())) {
		const d = new Date(Math.round((Number(v) - 25569) * 86400000));
		return isNaN(d.getTime()) ? '' : isoDay(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
	}
	const s = String(v).trim();
	const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
	if (dmy) return `${dmy[3]}-${pad(+dmy[2])}-${pad(+dmy[1])}`;
	const d = new Date(s);
	return isNaN(d.getTime()) ? '' : isoDay(d);
};

/** A small CSV reader (quoted cells, commas and new lines inside quotes). */
const readCsv = (text: string): any[][] => {
	const rows: any[][] = [];
	let row: any[] = [];
	let cell = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') {
				cell += '"';
				i++;
			} else if (c === '"') quoted = false;
			else cell += c;
		} else if (c === '"') quoted = true;
		else if (c === ',') {
			row.push(cell);
			cell = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && text[i + 1] === '\n') i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = '';
		} else cell += c;
	}
	if (cell !== '' || row.length) {
		row.push(cell);
		rows.push(row);
	}
	return rows;
};

let seq = 0;
const toRows = (grid: any[][]): { rows: Row[]; missing: boolean } => {
	const headAt = grid.findIndex(r => (r || []).some(c => HEADERS[norm(c)] === 'name'));
	if (headAt < 0) return { rows: [], missing: true };
	const fields = grid[headAt].map(c => HEADERS[norm(c)]);
	const rows: Row[] = [];
	for (const line of grid.slice(headAt + 1)) {
		if (!line || line.every(c => c == null || String(c).trim() === '')) continue;
		const get = (f: Field) => {
			const i = fields.indexOf(f);
			return i < 0 ? undefined : line[i];
		};
		const text = (f: Field) => String(get(f) ?? '').trim();
		rows.push({
			key: `r${++seq}`,
			name: text('name'),
			category: text('category'),
			unitName: text('unitName'),
			unitSymbol: text('unitSymbol'),
			tax: text('tax'),
			inclusive: yes(get('inclusive')),
			buyingPrice: text('buyingPrice'),
			sellingPrice: text('sellingPrice'),
			quantity: text('quantity'),
			date: toDay(get('date')),
			minStock: text('minStock'),
			barcode: text('barcode'),
			description: text('description'),
		});
	}
	return { rows, missing: false };
};

const numberOk = (v: string) => v.trim() === '' || (!isNaN(Number(v.replace(/,/g, ''))) && num(v) >= 0);

/** What's wrong with a row before it's sent, or ''. */
const problemOf = (r: Row, dupes: Set<string>) => {
	if (!r.name.trim()) return 'Needs a product name';
	if (dupes.has(r.name.trim().toLowerCase())) return 'Same name as another row';
	for (const [f, label] of [
		['buyingPrice', 'Buying price'],
		['sellingPrice', 'Selling price'],
		['quantity', 'Initial quantity'],
		['minStock', 'Minimum stock'],
		['tax', 'Tax %'],
	] as const)
		if (!numberOk(r[f])) return `${label} must be a number, 0 or more`;
	if (num(r.quantity) > 0 && !r.date) return 'Initial quantity needs an As Of Date';
	return '';
};

const withTax = (price: string, tax: string, inclusive: boolean) => (inclusive ? num(price) : round2(num(price) * (1 + num(tax) / 100)));

const HEAD_CSS = { '& th': { color: 'accent.contrast', fontWeight: 500, fontSize: '12px', letterSpacing: 'normal', textTransform: 'none', py: 2, h: '40px', borderBottomWidth: 0, whiteSpace: 'nowrap' } };
const ROW_CSS = { '&:nth-of-type(even)': { bg: 'bg.subtle' }, '& td': { px: 1, py: 1, verticalAlign: 'top' } };

const Cell: FC<{ value: string; onChange: (v: string) => void; w: string; type?: string; end?: boolean; label: string }> = ({ value, onChange, w, type, end, label }) => (
	<Input
		size='xs'
		w={w}
		type={type || 'text'}
		textAlign={end ? 'right' : undefined}
		aria-label={label}
		value={value}
		onChange={e => onChange(e.target.value)}
	/>
);

const ProductImportPage: FC = () => {
	const router = useRouter();
	const fileRef = useRef<HTMLInputElement>(null);
	const [rows, setRows] = useState<Row[]>([]);
	const [fileName, setFileName] = useState('');
	const [saving, setSaving] = useState<{ done: number; total: number } | null>(null);
	const [post] = usePostMutation();

	const categories = useGetAllQuery({ path: 'categories', limit: 1000, sort: 'name' });
	const units = useGetAllQuery({ path: 'units', limit: 1000, sort: 'name' });
	const taxes = useGetAllQuery({ path: 'taxes', limit: 1000 });
	const warehouses = useGetAllQuery({ path: 'warehouses', limit: 50 });

	const dupes = useMemo(() => {
		const seen = new Set<string>();
		const out = new Set<string>();
		for (const r of rows) {
			const k = r.name.trim().toLowerCase();
			if (!k) continue;
			if (seen.has(k)) out.add(k);
			seen.add(k);
		}
		return out;
	}, [rows]);

	const set = (key: string, field: Field, value: any) => setRows(rs => rs.map(r => (r.key === key ? { ...r, [field]: value, error: undefined } : r)));

	const downloadTemplate = async () => {
		const { default: writeExcelFile } = await import('write-excel-file/browser');
		const head = TEMPLATE_HEAD.map(value => ({ value, fontWeight: 'bold' as const }));
		const body = TEMPLATE_ROWS.map(r => r.map(value => (value === '' ? null : { value })));
		await writeExcelFile([head, ...body] as any, { columns: TEMPLATE_HEAD.map(h => ({ width: Math.max(14, h.length + 2) })) } as any).toFile('Product template.xlsx');
	};

	const choose = async (file: File | undefined) => {
		if (!file) return;
		try {
			let grid: any[][];
			if (/\.csv$/i.test(file.name)) grid = readCsv(await file.text());
			else {
				const { readSheet } = await import('read-excel-file/universal');
				grid = (await readSheet(file)) as any[][];
			}
			const { rows: read, missing } = toRows(grid);
			if (missing) {
				toaster.create({ title: 'No “Product Name” column', description: 'Use the template: its first row names the columns.', type: 'error' });
				return;
			}
			if (!read.length) {
				toaster.create({ title: 'The sheet has no products', description: 'Add a row under the column names.', type: 'info' });
				return;
			}
			setRows(read);
			setFileName(file.name);
		} catch {
			toaster.create({ title: 'Couldn’t read that file', description: 'Choose an Excel (.xlsx) or CSV file.', type: 'error' });
		} finally {
			if (fileRef.current) fileRef.current.value = '';
		}
	};

	/** The id of a record by name, making it when the books don't have it. */
	const resolver = (path: string, existing: any[], match: (doc: any, want: any) => boolean, body: (want: any) => any) => {
		const cache = [...existing];
		return async (want: any): Promise<string | undefined> => {
			const hit = cache.find(d => match(d, want));
			if (hit) return String(hit._id);
			const res: any = await post({ path, body: body(want) });
			const doc = res?.data?.doc || res?.data;
			if (!doc?._id) throw new Error(res?.error?.data?.message || `Couldn’t add ${path.replace(/-/g, ' ')} “${typeof want === 'object' ? want.name : want}”`);
			cache.push(doc);
			return String(doc._id);
		};
	};

	const save = async () => {
		if (!rows.length) return;
		const checked = rows.map(r => ({ ...r, error: problemOf(r, dupes) || undefined }));
		if (checked.some(r => r.error)) {
			setRows(checked);
			toaster.create({ title: 'Fix the marked rows first', description: `${checked.filter(r => r.error).length} row(s) need a change.`, type: 'error' });
			return;
		}
		const lower = (s: any) => String(s || '').trim().toLowerCase();
		const categoryId = resolver('categories', categories.data?.doc || [], (d, w) => lower(d.name) === lower(w), w => ({ name: w }));
		const unitId = resolver(
			'units',
			units.data?.doc || [],
			(d, w) => (w.name && lower(d.name) === lower(w.name)) || (!w.name && lower(d.symbol) === lower(w.symbol)),
			w => ({ name: w.name || w.symbol, symbol: w.symbol || w.name })
		);
		const taxId = resolver('taxes', taxes.data?.doc || [], (d, w) => num(d.percentage) === w, w => ({ name: `VAT ${w}%`, percentage: w }));

		setSaving({ done: 0, total: checked.length });
		const left: Row[] = [];
		let made = 0;
		for (const r of checked) {
			try {
				// HK's item: price is the selling price, buyPrice the cost; the sheet's "prices include tax" has no field.
				const body: any = {
					kind: 'product',
					name: r.name.trim(),
					buyPrice: num(r.buyingPrice),
					price: num(r.sellingPrice),
					isActive: true,
				};
				if (r.category) body.categories = [await categoryId(r.category)];
				if (r.unitName || r.unitSymbol) body.unit = await unitId({ name: r.unitName, symbol: r.unitSymbol });
				if (num(r.tax) > 0) body.buyTax = body.saleTax = await taxId(num(r.tax));
				if (r.minStock) body.minStock = num(r.minStock);
				if (r.barcode) body.barcode = r.barcode;
				if (r.description) body.description = r.description;
				const warehouse = (warehouses.data?.doc || [])[0]?._id;
				if (num(r.quantity) > 0 && warehouse) body.openingStock = [{ warehouse, stock: num(r.quantity) }];
				const res: any = await post({ path: 'items', body });
				if (res?.error) throw new Error(res.error?.data?.message || 'Not saved');
				made++;
			} catch (e: any) {
				left.push({ ...r, error: e?.message || 'Not saved' });
			}
			setSaving(s => (s ? { ...s, done: s.done + 1 } : s));
		}
		setSaving(null);
		setRows(left);
		if (!left.length) setFileName('');
		toaster.create({
			title: made ? `${made} product${made === 1 ? '' : 's'} imported` : 'No products imported',
			description: left.length ? `${left.length} row(s) stayed — the reason is under each.` : undefined,
			type: left.length ? (made ? 'warning' : 'error') : 'success',
		});
	};

	const cols: { label: string; w?: string }[] = [
		{ label: 'Product Name' },
		{ label: 'Category' },
		{ label: 'Unit' },
		{ label: 'Tax %' },
		{ label: 'Prices Include Tax?' },
		{ label: 'Buying Price' },
		{ label: 'Buying Price + Tax' },
		{ label: 'Selling Price' },
		{ label: 'Selling Price + Tax' },
		{ label: 'Initial Quantity' },
		{ label: 'As Of Date' },
		{ label: 'Minimum Stock Quantity' },
		{ label: 'Barcode' },
		{ label: 'Description' },
		{ label: 'Action' },
	];

	return (
		<Layout
			title='Import Products'
			path='products/import'>
			<Flex
				direction='column'
				gap={5}
				pb={10}>
				<Flex
					align='center'
					justify='space-between'
					gap={3}
					wrap='wrap'
					pb={3}
					borderBottomWidth='1px'
					borderColor='border.muted'>
					<Text
						fontSize='sm'
						color='fg.muted'>
						{fileName ? `${fileName} · ${rows.length} row${rows.length === 1 ? '' : 's'}` : 'Download the template, fill it in Excel, then choose it here.'}
					</Text>
					<Flex gap={2}>
						<Button
							size='sm'
							variant='outline'
							onClick={downloadTemplate}>
							<Download size={14} /> Download Template
						</Button>
						<Button
							size='sm'
							onClick={() => fileRef.current?.click()}>
							<FileUp size={14} /> Choose File
						</Button>
						<input
							ref={fileRef}
							type='file'
							hidden
							accept='.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv'
							onChange={e => choose(e.target.files?.[0])}
						/>
					</Flex>
				</Flex>

				<Box overflowX='auto'>
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row
								bg='accent.solid'
								css={HEAD_CSS}>
								{cols.map(c => (
									<Table.ColumnHeader key={c.label}>{c.label}</Table.ColumnHeader>
								))}
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{rows.length === 0 && (
								<Table.Row>
									<Table.Cell
										colSpan={cols.length}
										textAlign='center'
										color='fg.muted'
										py={8}>
										No file chosen yet.
									</Table.Cell>
								</Table.Row>
							)}
							{rows.map(r => (
								<Table.Row
									key={r.key}
									css={ROW_CSS}>
									<Table.Cell>
										<Cell
											w='180px'
											label='Product name'
											value={r.name}
											onChange={v => set(r.key, 'name', v)}
										/>
										{r.error && (
											<Text
												fontSize='11px'
												color='fg.error'
												mt={1}
												maxW='180px'>
												{r.error}
											</Text>
										)}
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='120px'
											label='Category'
											value={r.category}
											onChange={v => set(r.key, 'category', v)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Flex gap={1}>
											<Cell
												w='80px'
												label='Unit name'
												value={r.unitName}
												onChange={v => set(r.key, 'unitName', v)}
											/>
											<Cell
												w='56px'
												label='Unit symbol'
												value={r.unitSymbol}
												onChange={v => set(r.key, 'unitSymbol', v)}
											/>
										</Flex>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='60px'
											end
											label='Tax %'
											value={r.tax}
											onChange={v => set(r.key, 'tax', v)}
										/>
									</Table.Cell>
									<Table.Cell textAlign='center'>
										<input
											type='checkbox'
											aria-label='Prices include tax'
											checked={r.inclusive}
											onChange={e => set(r.key, 'inclusive', e.target.checked)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='84px'
											end
											label='Buying price'
											value={r.buyingPrice}
											onChange={v => set(r.key, 'buyingPrice', v)}
										/>
									</Table.Cell>
									<Table.Cell
										textAlign='right'
										fontVariantNumeric='tabular-nums'
										pt='10px !important'>
										{money(withTax(r.buyingPrice, r.tax, r.inclusive))}
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='84px'
											end
											label='Selling price'
											value={r.sellingPrice}
											onChange={v => set(r.key, 'sellingPrice', v)}
										/>
									</Table.Cell>
									<Table.Cell
										textAlign='right'
										fontVariantNumeric='tabular-nums'
										pt='10px !important'>
										{money(withTax(r.sellingPrice, r.tax, r.inclusive))}
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='72px'
											end
											label='Initial quantity'
											value={r.quantity}
											onChange={v => set(r.key, 'quantity', v)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='128px'
											type='date'
											label='As of date'
											value={r.date}
											onChange={v => set(r.key, 'date', v)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='72px'
											end
											label='Minimum stock quantity'
											value={r.minStock}
											onChange={v => set(r.key, 'minStock', v)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='110px'
											label='Barcode'
											value={r.barcode}
											onChange={v => set(r.key, 'barcode', v)}
										/>
									</Table.Cell>
									<Table.Cell>
										<Cell
											w='160px'
											label='Description'
											value={r.description}
											onChange={v => set(r.key, 'description', v)}
										/>
									</Table.Cell>
									<Table.Cell textAlign='center'>
										<IconButton
											size='xs'
											variant='ghost'
											colorPalette='red'
											aria-label={`Remove ${r.name || 'row'}`}
											title='Remove'
											onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))}>
											<Trash2 />
										</IconButton>
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table.Root>
				</Box>

				<Flex
					gap={3}
					align='center'
					pt={4}
					borderTopWidth='1px'
					borderColor='border.muted'>
					<Button
						size='sm'
						disabled={!rows.length}
						loading={!!saving}
						loadingText={saving ? `Saving ${saving.done}/${saving.total}` : undefined}
						onClick={save}>
						Save
					</Button>
					<Button
						size='sm'
						variant='outline'
						colorPalette='red'
						disabled={!!saving}
						onClick={() => {
							if (rows.length) {
								setRows([]);
								setFileName('');
							} else router.push('/products');
						}}>
						Cancel
					</Button>
				</Flex>
			</Flex>
		</Layout>
	);
};

export default ProductImportPage;
