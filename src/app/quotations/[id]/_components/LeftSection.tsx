import React from 'react';
import { Heading, useColorModeValue } from '@chakra-ui/react';
import { Align, PosInput } from '@/components/library';

const LeftSection = ({ totals }: { totals: any }) => {
	const borderColor = useColorModeValue('#bbb', 'stroke.deepD');
	return (
		<>
			<Align
				py={3}
				borderBottom='1px dashed'
				borderTop='1px dashed'
				borderColor={borderColor}
			>
				<Heading size='sm'>Quotation Summary</Heading>
			</Align>

			<PosInput
				valueType='price'
				value={totals.grandTotal}
				label='Grand Total'
				isDisabled
			/>
			<PosInput
				valueType='price'
				value={totals.taxAmount}
				label='Tax Amount'
				isDisabled
			/>
			<PosInput
				valueType='price'
				value={totals.discount}
				label='Discount'
				isDisabled
			/>
			<PosInput
				valueType='price'
				value={totals.netReceivable}
				label='Net Receivable'
				isDisabled
			/>
		</>
	);
};

export default LeftSection;
