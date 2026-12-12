'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Button, Flex, Image, Input, Switch, Text } from '@chakra-ui/react';
import { Layout } from '@/components/library';
import { Dropdown } from '@/components/library/cl';
import { UploadModal } from '@/components/library';
import { useGetAllQuery, useUpdateByIdMutation } from '@/components/library/store';
import { toaster } from '@/components/ui/toaster';
import { useRouter, useSearchParams } from 'next/navigation';

/**
 * HK-27: DiziCashier's Settings in tabs, on the one AccountingSettings document (accounting-settings). Each tab is one
 * section of that document (account, inventory, item, trader, purchase, sale, returns, invoice, printer); saving
 * sends just that section, which the backend merges. The Invoice tab holds the options the backend PDFs read
 * (HK-13); Printer holds the default paper size per document and auto-print after Save & Print.
 */

type F = { key: string; label: string; type: 'bool' | 'number' | 'text' | 'size' | 'select' | 'image'; hint?: string; options?: { value: string; label: string }[] };
const SIZES = [
	{ value: 'a4', label: 'A4' },
	{ value: '80', label: '80 mm receipt' },
	{ value: '58', label: '58 mm receipt' },
];
const b = (key: string, label: string, hint?: string): F => ({ key, label, type: 'bool', hint });
const n = (key: string, label: string, hint?: string): F => ({ key, label, type: 'number', hint });
const t = (key: string, label: string, hint?: string): F => ({ key, label, type: 'text', hint });
const img = (key: string, label: string, hint?: string): F => ({ key, label, type: 'image', hint });
const sz = (key: string, label: string, hint?: string): F => ({ key, label, type: 'size', hint });

const TABS: { key: string; label: string; fields: F[] }[] = [
	{ key: 'company', label: 'Company', fields: [
		t('name', 'Company name', 'Shown at the top of the sidebar. Blank shows HK Lifestyle.'),
		img('logo', 'Logo', 'Upload your logo. Blank shows the name only.'),
	] },
	{ key: 'invoice', label: 'Invoice', fields: [
		b('logo', 'Show logo'), b('hideCompany', 'Hide company name and address'), b('seal', 'Paid / Due / COD stamp'),
		t('watermark', 'Watermark text'), b('paymentDetails', 'Payment details'), b('itemTax', 'Tax per item'),
		b('previousBalance', 'Previous balance'), b('signature', 'Signature line'), b('totalQty', 'Total quantity'),
		b('qr', 'QR code of the PDF address'), t('footer', 'Footer text'), n('nameChars', 'Clip item names to (0 = no clip)'),
		b('images', 'Item pictures on A4'),
	] },
	{ key: 'printer', label: 'Printer', fields: [
		sz('sale', 'Sales invoice size'), sz('order', 'Online order size'), sz('receipt', 'Payment receipt size'),
		b('autoPrint', 'Open the print page after Save & Print'),
	] },
	{ key: 'account', label: 'Account', fields: [b('allowNegativeBalance', 'Allow negative account balance'), b('resaleItemsAsAsset', 'Resale items as asset')] },
	{ key: 'inventory', label: 'Manage Inventory', fields: [b('allowNegativeStock', 'Allow negative stock'), b('batchExpiry', 'Batch and expiry'), b('manualBatchCode', 'Manual batch code')] },
	{ key: 'item', label: 'Item', fields: [
		n('quantityDecimals', 'Quantity decimals'), b('taxInclusive', 'Prices include tax'), b('minStockAlert', 'Minimum stock alert'),
		b('barcode', 'Barcode'), b('sku', 'SKU'), b('wholesalePrice', 'Wholesale price'), b('serialItems', 'Serial items'),
		b('showBuyingPrice', 'Show buying price'), b('attributes', 'Attributes'),
	] },
	{ key: 'trader', label: 'Trader', fields: [
		b('customerCode', 'Customer code'), b('supplierCode', 'Supplier code'), b('autoCodes', 'Generate codes automatically'),
		b('codeMandatory', 'Code is required'), b('contactMandatory', 'Contact is required'), b('districtArea', 'District and area'),
	] },
	{ key: 'purchase', label: 'Purchase', fields: [
		b('itemDiscount', 'Discount per item'), b('itemVat', 'Tax per item'), b('lastPrice', 'Show last price'),
		b('updateBuyingPrice', 'Update buying price on purchase'), b('setSellingPrice', 'Set selling price on purchase'), b('showCreator', 'Show creator'),
	] },
	{ key: 'sale', label: 'Sale', fields: [
		b('focusNextLine', 'Focus next line'), b('lastPrice', 'Show last price'), b('discountOnVat', 'Discount on tax'), b('vatInclusive', 'Tax inclusive'),
		b('showContact', 'Show contact'), b('deliverLater', 'Deliver later'), b('itemDiscount', 'Discount per item'), b('roundUpDiscount', 'Round up discount'),
		b('expectedPaymentDate', 'Expected payment date'), b('salesRepresentatives', 'Sales representatives'), b('installments', 'Installments'),
		b('showSalesPerson', 'Show sales person'), b('shippingCharge', 'Shipping charge'), b('quotationValidity', 'Quotation validity'),
		n('editDays', 'Days a sale can be edited (0 = always)'),
	] },
	{ key: 'returns', label: 'Return / Exchange', fields: [b('cashBack', 'Cash back'), b('returnExchanged', 'Return exchanged items'), n('days', 'Return within days (0 = any)'), n('times', 'Times an item can be returned (0 = any)')] },
];

const AccountingSettingsPage: FC = () => {
	const { data, isFetching } = useGetAllQuery({ path: 'accounting-settings', limit: 1 });
	const [update, { isLoading }] = useUpdateByIdMutation();
	const doc: any = (data?.doc as any[])?.[0];
	const params = useSearchParams();
	const router = useRouter();
	// Product attributes moved to their own page (Tools → Product Settings); old links land there.
	useEffect(() => {
		if (params.get('tab') === 'attributes') router.replace('/product-settings');
	}, [params, router]);
	const [tab, setTab] = useState(() => (TABS.some(x => x.key === params.get('tab')) ? (params.get('tab') as string) : 'company'));
	const [vals, setVals] = useState<Record<string, any>>({});

	useEffect(() => {
		if (doc) setVals(Object.fromEntries(TABS.filter(x => x.fields.length).map(x => [x.key, { ...(doc[x.key] || {}) }])));
	}, [doc]);

	const cur = TABS.find(x => x.key === tab)!;
	const sec = vals[tab] || {};
	const set = (k: string, v: any) => setVals(s => ({ ...s, [tab]: { ...s[tab], [k]: v } }));

	const save = async () => {
		const res: any = await update({ path: 'accounting-settings', id: doc?._id || 'one', body: { [tab]: sec } });
		if (res?.error) toaster.create({ type: 'error', title: res.error?.data?.message || 'Couldn’t save' });
		else toaster.create({ type: 'success', title: `${cur.label} settings saved` });
	};

	return (
		<Layout title='Settings' path='accounting-settings'>
			<Flex gap={2} wrap='wrap' mb={5}>
				{TABS.map(x => (
					<Button key={x.key} size='sm' variant={tab === x.key ? 'solid' : 'outline'} onClick={() => setTab(x.key)}>{x.label}</Button>
				))}
			</Flex>
			<Flex direction='column' gap={3} maxW='640px' opacity={isFetching ? 0.6 : 1}>
				{cur.fields.map(f => (
					<Flex key={f.key} justify='space-between' align='center' gap={4} borderBottomWidth='1px' pb={2}>
						<Box>
							<Text fontSize='sm'>{f.label}</Text>
							{f.hint && <Text fontSize='xs' color='fg.muted'>{f.hint}</Text>}
						</Box>
						{f.type === 'bool' ? (
							<Switch.Root size='sm' checked={!!sec[f.key]} onCheckedChange={e => set(f.key, e.checked)}>
								<Switch.HiddenInput aria-label={f.label} />
								<Switch.Control />
							</Switch.Root>
						) : f.type === 'size' ? (
							<Box w='180px'><Dropdown size='sm' value={sec[f.key] || 'a4'} onChange={v => set(f.key, v)} items={SIZES} /></Box>
						) : f.type === 'image' ? (
							<Flex align='center' gap={3} flexShrink={0}>
								{sec[f.key] && <Image src={sec[f.key]} alt='Logo' h='40px' maxW='120px' objectFit='contain' />}
								<UploadModal type='add' handleImage={(v: any) => set(f.key, Array.isArray(v) ? v[0] : v)} folder='logo' fileType='image'>
									<Button size='sm' variant='outline'>{sec[f.key] ? 'Change logo' : 'Upload logo'}</Button>
								</UploadModal>
								{sec[f.key] && <Button size='sm' variant='ghost' onClick={() => set(f.key, '')}>Remove</Button>}
							</Flex>
						) : f.type === 'number' ? (
							<Input size='sm' w='120px' type='number' textAlign='right' value={sec[f.key] ?? 0} onChange={e => set(f.key, Number(e.target.value))} />
						) : (
							<Input size='sm' w='260px' value={sec[f.key] || ''} onChange={e => set(f.key, e.target.value)} />
						)}
					</Flex>
				))}
				<Box><Button size='sm' onClick={save} loading={isLoading} disabled={!doc}>Save {cur.label}</Button></Box>
			</Flex>
		</Layout>
	);
};

export default AccountingSettingsPage;
