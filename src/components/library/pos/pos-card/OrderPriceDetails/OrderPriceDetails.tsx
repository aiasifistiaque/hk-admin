import { FC } from 'react';
import { Heading } from '@chakra-ui/react';
import { Price } from '../../../';
import { OPDContainer, OPDBottomContainer, OPDProps } from '.';
import PriceItem from '../PriceItem';

const OrderPriceDetails: FC<OPDProps> = ({
	total,
	subTotal,
	discount,
	roundUpDiscount,
	shipping,
	vat,
}) => {
	// const netPayable =
	// 	Number(subTotal || 0) +
	// 	Number(vat || 0) +
	// 	Number(shipping || 0) -
	// 	Number(discount || 0);
	return (
		<OPDContainer>
			<>
				<PriceItem title='Sub Total'>{subTotal}</PriceItem>
				<PriceItem title='VAT (+)'>{vat}</PriceItem>
				<PriceItem title='Shipping (+)'>{shipping}</PriceItem>
				<PriceItem title='Discount (-)'>{discount}</PriceItem>
				{Number(roundUpDiscount) > 0 && (
					<PriceItem title='Round-Up Discount (-)'>{Number(roundUpDiscount)}</PriceItem>
				)}
			</>

			<OPDBottomContainer>
				<Heading size='md'>Net Payable</Heading>
				<Heading size='md' textAlign='right'>
					<Price>{total}</Price>
				</Heading>
			</OPDBottomContainer>
		</OPDContainer>
	);
};

export default OrderPriceDetails;
