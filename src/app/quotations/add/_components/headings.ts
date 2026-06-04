export type HeadingProps = {
	content: string;
	isNumeric?: boolean;
};

const HEADINGS: HeadingProps[] = [
	{ content: '#' },
	{ content: 'Item' },
	{ content: 'Quantity' },
	{ content: 'Price' },
	{ content: 'Sub Total', isNumeric: true },
	{ content: 'Action' },
];

export default HEADINGS;
