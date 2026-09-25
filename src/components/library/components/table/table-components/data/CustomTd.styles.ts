import { FlexProps, ImageProps } from '@chakra-ui/react';

const PADDING_Y = 1.5;
const PADDING_X = 4;

const IMG_SIZE = { base: '50px', md: '40px' };

export const tdCss = (type: any, heading: any): any => ({
	maxW: type === 'image-text' ? '240px' : '160px',
	border: 'none',
	whiteSpace: 'normal',
	wordBreak: 'normal',
	overflowWrap: 'break-word',
	py: PADDING_Y,
	px: {
		base: 0,
		md: PADDING_X,
	},
	fontWeight: '400',
	gap: heading ? 2 : { base: 4, md: 0 },
	flexDir: heading ? 'column' : 'row',
	fontSize: {
		base: type === 'image-text' ? '1.2rem' : '1rem',
		md: '.9rem',
	},
});

export const imageBoxCss: FlexProps = {
	w: IMG_SIZE,
	h: IMG_SIZE,
	minW: IMG_SIZE,
	mr: { base: 2, md: 0 },
};

export const imageCss: ImageProps = {
	objectFit: 'contain',
	h: IMG_SIZE,
	w: IMG_SIZE,
	alt: 'img',
	bg: '#ebebeb',
	_dark: {
		bg: '#2d2d2d',
	},
};
