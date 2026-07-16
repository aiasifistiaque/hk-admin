export type HeadingProps = {
	content: string;
	isNumeric?: boolean;
};

const headings: HeadingProps[] = [
	{
		content: '#',
	},
	{
		content: 'Product Name',
	},

	{
		content: 'In Hand (From)',
	},

	{
		content: 'Transfer Qty',
	},
	{
		content: 'Action',
	},
];

export default headings;
