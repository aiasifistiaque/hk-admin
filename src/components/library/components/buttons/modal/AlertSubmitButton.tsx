import { FC, ReactNode } from 'react';
import { Button, ButtonProps } from '@chakra-ui/react';

type ModalSubmitButtonProps = ButtonProps & {
	isLoading: boolean;
	children?: ReactNode;
};

const AlertSubmitButton: FC<ModalSubmitButtonProps> = ({ children, isLoading, ...props }) => {
	return (
		<Button
			type='submit'
			colorScheme='brand'
			ml={2}
			size='sm'
			pointerEvents={isLoading ? 'none' : 'auto'}
			opacity={isLoading ? 0.6 : 1}
			{...props}>
			{isLoading ? 'Processing...' : children || 'Confirm'}
		</Button>
	);
};

export default AlertSubmitButton;
