import { FC, RefObject } from 'react';
import { Button } from '@chakra-ui/react';
import { CreateModal, CreateServerModal } from '../../..';

interface MenuModalTriggersProps {
	dataModel?: any;
	model?: string;
	item?: any;
	btnRef: RefObject<any>;
	addItemRef: RefObject<any>;
	onItemAdd: (item: any) => void;
}

const MenuModalTriggers: FC<MenuModalTriggersProps> = ({
	dataModel,
	model,
	item,
	btnRef,
	addItemRef,
	onItemAdd,
}) => {
	const canAddItem = item?.addItem || item?.schema?.addItem;
	const targetModel = model || item?.model || item?.schema?.model;

	return (
		<>
			{dataModel && (
				<CreateModal
					data={dataModel}
					path={model || ''}
					trigger={
						<Button display='none' ref={btnRef}>
							Add new {targetModel}
						</Button>
					}
					type='post'
					onSuccess={(created: any) => onItemAdd(created)}
				/>
			)}
			{canAddItem && (
				<CreateServerModal
					onNewItemAdd={(created: any) => onItemAdd(created)}
					path={targetModel}
					trigger={
						<Button display='none' ref={addItemRef}>
							Add New Item
						</Button>
					}
				/>
			)}
		</>
	);
};

export default MenuModalTriggers;
