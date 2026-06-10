import React from 'react';
import { Grid, GridItem } from '@chakra-ui/react';
import {
	currency,
	OrderItemHeading,
	OrderItemsContainer,
	OrderItemText,
	OrderRightSectionContainer,
	Price,
	useGetByIdQuery,
} from '@/components/library';

const QuotationItems = ({ data }: { data: any }) => {
	return (
		<>
			<OrderRightSectionContainer>
				<OrderItemHeading>Description</OrderItemHeading>
				<OrderItemHeading textAlign='center'>Price</OrderItemHeading>
				<OrderItemHeading textAlign='center'>Qty</OrderItemHeading>
				<OrderItemHeading textAlign='right'>Sub Total</OrderItemHeading>
			</OrderRightSectionContainer>
			<OrderItemsContainer>
				{data?.items?.map((item: any, i: number) => (
					<QuotationItem
						index={i}
						item={item}
						key={i}
					/>
				))}
			</OrderItemsContainer>
		</>
	);
};

const QuotationItem = ({ item, index }: { item: any; index: number }) => {
	const { data } = useGetByIdQuery({ path: 'products', id: item?._id });
	const qty = Number(item?.qty || 1);
	const unitPrice = Number(item?.unitPrice || item?.price || 0);
	const lineTotal = unitPrice ? unitPrice * qty : Number(item?.totalPrice || 0);

	return (
		<Grid gridTemplateColumns='2fr 1fr 1fr 1fr'>
			<OrderItemText fontWeight='600'>
				{index + 1}. {item?.name} (SKU: {data?.sku || '--'}){' '}
				{item?.variantName && `- ${item?.variantName}`}
			</OrderItemText>
			<GridItem textAlign='center'>
				{currency.symbol}
				{unitPrice.toFixed(2)}
			</GridItem>
			<GridItem textAlign='center'>{qty}</GridItem>
			<GridItem textAlign='right'>
				<Price>{lineTotal}</Price>
			</GridItem>
		</Grid>
	);
};

export default QuotationItems;
