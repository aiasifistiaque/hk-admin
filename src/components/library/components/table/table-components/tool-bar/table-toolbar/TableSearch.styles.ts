import { InputGroupProps, InputProps, InputRightAddonProps } from '@chakra-ui/react';
import { radius, sizes } from '../../../../../config';

export const inputGroupCss: InputGroupProps = {
	flex: 1,
	size: 'sm',
	w: { base: 'full', lg: 300 },
};

export const inputCss: InputProps = {
	outline: 'none',
	focusBorderColor: 'transparent',
	_focus: {
		borderColor: 'transparent',
		boxShadow: 'none',
		outline: 'none',
		outlineOffset: 0,
	},
	h: sizes.SEARCH_BAR_HEIGHT,
	borderRadius: radius.BUTTON,
	placeholder: 'Search',
	_light: {
		bg: 'container.newLight',
		borderColor: 'container.borderLight',
	},
};

export const addOnCss: InputRightAddonProps = {
	h: sizes.SEARCH_BAR_HEIGHT,
	borderRightRadius: radius.BUTTON,
	_dark: {
		bg: 'container.dark',
		borderColor: 'border.dark',
		borderLeftColor: 'border.dark',
	},
	_light: {
		borderLeftColor: 'container.borderLight',
		bg: 'container.newLight',
	},
};
