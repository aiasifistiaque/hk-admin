'use client';

import { FC, ReactNode, useState } from 'react';
import { Button, Flex, Text } from '@chakra-ui/react';

import { useGetAllQuery, useLazyGetAllQuery } from '../store';

/**
 * Mint Accounting: a product's Barcode box, as DiziCashier's item form has it. While it's empty a
 * "Generate Barcode" button sits beside it; it hands out the store's next free number, six digits
 * with leading zeros (000001, 000002…) as DiziCashier's GenerateBarcodeForItem does, skipping every
 * code any product of this store already has. A code another product has shows "Barcode already exists".
 */

const blank = (v: any) => v === undefined || v === null || String(v).trim() === '';

/** The next six-digit code after the highest numeric one in use, never one that's taken. */
export const nextBarcode = (codes: string[]): string => {
	const taken = new Set(codes.map(c => String(c).trim()).filter(Boolean));
	let n = 0;
	taken.forEach(c => {
		if (/^\d{1,6}$/.test(c)) n = Math.max(n, Number(c));
	});
	let code = '';
	do {
		n += 1;
		code = String(n).padStart(6, '0');
	} while (taken.has(code));
	return code;
};

type Props = {
	name: string;
	value: any;
	formData: any;
	setFormData: (fn: any) => void;
	setChangedData?: (fn: any) => void;
	children: ReactNode;
};

const BarcodeField: FC<Props> = ({ name, value, formData, setFormData, setChangedData, children }) => {
	const code = blank(value) ? '' : String(value).trim();
	const self = formData?._id ? String(formData._id) : '';
	const same = useGetAllQuery({ path: 'products', limit: 2, filters: { barcode: code } }, { skip: !code });
	const taken = !!code && (same.data?.doc || []).some((p: any) => String(p?._id) !== self);

	const [findProducts] = useLazyGetAllQuery();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	const generate = async () => {
		setBusy(true);
		setError('');
		try {
			// Every product's code, fresh from the server, so one saved a moment ago isn't handed out again.
			const res: any = await findProducts({ path: 'products', limit: 100000, sort: '-createdAt' }).unwrap();
			const next = nextBarcode((res?.doc || []).map((p: any) => p?.barcode).filter((c: any) => !blank(c)));
			setFormData((prev: any) => ({ ...prev, [name]: next }));
			setChangedData?.((prev: any) => ({ ...prev, [name]: next }));
		} catch {
			setError('Couldn’t generate a barcode. Try again.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<Flex
			direction='column'
			gap={1}>
			<Flex
				align='flex-end'
				gap={2}>
				<Flex
					flex={1}
					minW={0}
					direction='column'>
					{children}
				</Flex>
				{!code && (
					<Button
						size='sm'
						variant='outline'
						flexShrink={0}
						loading={busy}
						loadingText='Generating'
						onClick={generate}>
						Generate Barcode
					</Button>
				)}
			</Flex>
			{(taken || error) && (
				<Text
					fontSize='xs'
					color='fg.error'>
					{taken ? 'Barcode already exists' : error}
				</Text>
			)}
		</Flex>
	);
};

export default BarcodeField;
