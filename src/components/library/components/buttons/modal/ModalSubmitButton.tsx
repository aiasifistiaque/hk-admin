import { FC, ReactNode } from 'react';
import { Button, ButtonProps } from '@chakra-ui/react';

type ModalSubmitButtonProps = ButtonProps & {
	isLoading: boolean;
	children?: ReactNode;
};

const ModalSubmitButton: FC<ModalSubmitButtonProps> = ({ children, isLoading, ...props }) => {
	return (
		<Button
			size='sm'
			type='submit'
			pointerEvents={isLoading ? 'none' : 'auto'}
			opacity={isLoading ? 0.6 : 1}
			{...props}>
			{isLoading ? 'Processing...' : children || 'Confirm'}
		</Button>
	);
};

export default ModalSubmitButton;
