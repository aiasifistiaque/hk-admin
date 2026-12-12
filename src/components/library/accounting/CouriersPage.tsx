'use client';

import { FC, useEffect, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Input, Link, Text } from '@chakra-ui/react';
import { CircleAlert, CircleCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { Layout } from '@/components/library';
import { CopyValue, Dropdown } from '@/components/library/cl';
import { PromptDialog } from '@/components/library/modals';
import { PasswordInput } from '@/components/ui/password-input';
import { toaster } from '@/components/ui/toaster';
import {
	useHkCouriersQuery,
	useHkDisconnectCourierMutation,
	useHkSaveCourierMutation,
	useHkTestCourierMutation,
	type HkCourierCard,
	type HkCourierField,
} from '../store/services/hkCourierApi';

/**
 * Couriers (copied from Mint's commerce/couriers/CourierCards): HK's own Steadfast, Pathao and RedX merchant keys.
 * Saving new keys tests them with the courier at once; only a tested courier shows in Send to courier on an order.
 * Keys are stored sealed and never come back to the panel — a saved key shows as "Saved", blank keeps it.
 */

const errorOf = (res: any) => res?.error?.data?.message || 'Try again.';

/** A field's help text sits under its input, so side-by-side fields keep their inputs on one line. */
const Help: FC<{ children?: string }> = ({ children }) =>
	children ? (
		<Text
			mt={1}
			fontSize='xs'
			color='fg.subtle'>
			{children}
		</Text>
	) : null;

const Label: FC<{ children: any; helper?: string }> = ({ children, helper }) => (
	<Box mb={1}>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{children}
		</Text>
		{helper && (
			<Text
				fontSize='xs'
				color='fg.subtle'>
				{helper}
			</Text>
		)}
	</Box>
);

const CourierBox: FC<{ card: HkCourierCard }> = ({ card }) => {
	const conn = card.connection;
	const [keys, setKeys] = useState<Record<string, string>>({});
	const [settings, setSettings] = useState<Record<string, any>>(conn?.settings || {});
	const [mode, setMode] = useState<string>(conn?.mode || 'live');
	const [removing, setRemoving] = useState(false);
	const [save, saving] = useHkSaveCourierMutation();
	const [test, testing] = useHkTestCourierMutation();
	const [disconnect, disconnecting] = useHkDisconnectCourierMutation();

	useEffect(() => {
		setSettings(conn?.settings || {});
		setMode(conn?.mode || 'live');
	}, [conn?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

	const typed = Object.fromEntries(Object.entries(keys).filter(([, v]) => v.trim()));
	const missing = card.fields.credentials.filter(f => !conn?.keys?.[f.key]?.set && !typed[f.key]);

	const onSave = async () => {
		const res: any = await save({ id: card.id, keys: typed, settings, ...(card.sandbox ? { mode } : {}) });
		if (res.error) return toaster.create({ title: `${card.name} not saved`, description: errorOf(res), type: 'error' });
		setKeys({});
		const t = res.data?.doc?.connection?.test;
		toaster.create({ title: t?.ok ? `${card.name} connected` : `${card.name} saved`, description: t?.message, type: t && !t.ok ? 'warning' : 'success' });
	};
	const onTest = async () => {
		const res: any = await test(card.id);
		if (res.error) return toaster.create({ title: 'Test failed', description: errorOf(res), type: 'error' });
		const t = res.data?.doc?.connection?.test;
		toaster.create({ title: t?.ok ? 'Connected' : 'Not connected', description: t?.message, type: t?.ok ? 'success' : 'error' });
	};
	const onDisconnect = async () => {
		const res: any = await disconnect(card.id);
		setRemoving(false);
		if (res.error) return toaster.create({ title: 'Not disconnected', description: errorOf(res), type: 'error' });
		setKeys({});
		toaster.create({ title: `${card.name} disconnected`, type: 'success' });
	};

	const choicesOf = (f: HkCourierField) => (f.options?.length ? f.options : f.from === 'stores' ? conn?.cache?.stores || [] : []);

	return (
		<Box
			borderWidth='1px'
			borderColor='border'
			rounded='md'
			p={5}>
			<Flex
				justify='space-between'
				align='start'
				gap={3}
				mb={4}
				wrap='wrap'>
				<Box>
					<Flex
						align='center'
						gap={2}>
						<Text
							fontWeight={600}
							fontSize='md'>
							{card.name}
						</Text>
						{conn?.tested ? (
							<Badge colorPalette='green'>Connected</Badge>
						) : conn ? (
							<Badge colorPalette='orange'>Not tested</Badge>
						) : (
							<Badge>Not connected</Badge>
						)}
						{conn && card.sandbox && conn.mode === 'test' && <Badge colorPalette='purple'>Test account</Badge>}
					</Flex>
					{conn?.test?.message && (
						<Flex
							align='center'
							gap={1.5}
							mt={1}
							fontSize='sm'
							color={conn.test.ok ? 'fg.success' : 'red.500'}>
							{conn.test.ok ? <CircleCheck size={14} /> : <CircleAlert size={14} />}
							<Text>{conn.test.message}</Text>
						</Flex>
					)}
				</Box>
				<Flex
					align='center'
					gap={4}
					minH='28px'
					fontSize='sm'>
					{card.links?.keys && (
						<Link
							href={card.links.keys}
							target='_blank'
							rel='noreferrer'
							color='fg.muted'>
							Get keys <ExternalLink size={12} />
						</Link>
					)}
					{!conn && card.links?.signUp && (
						<Link
							href={card.links.signUp}
							target='_blank'
							rel='noreferrer'
							color='fg.muted'>
							Open an account <ExternalLink size={12} />
						</Link>
					)}
				</Flex>
			</Flex>

			{card.sandbox && (
				<Box
					mb={4}
					maxW='260px'>
					<Label helper='A test account books nothing real.'>Account</Label>
					<Dropdown
						size='sm'
						value={mode}
						onChange={setMode}
						items={[
							{ value: 'live', label: 'Live (real parcels)' },
							{ value: 'test', label: 'Test account' },
						]}
					/>
				</Box>
			)}

			<Grid
				templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
				gap={3}
				mb={4}>
				{card.fields.credentials.map(f => {
					const saved = conn?.keys?.[f.key];
					const props = {
						size: 'sm' as const,
						value: keys[f.key] ?? '',
						placeholder: saved?.set ? (saved.value ? saved.value : 'Saved — leave blank to keep') : '',
						onChange: (e: any) => setKeys(k => ({ ...k, [f.key]: e.target.value })),
						autoComplete: 'off',
					};
					return (
						<Box key={f.key}>
							<Label>{f.label}</Label>
							{f.secret ? <PasswordInput {...props} /> : <Input {...props} />}
							<Help>{f.helper}</Help>
						</Box>
					);
				})}
			</Grid>

			{conn && card.fields.settings.length > 0 && (
				<Grid
					templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
					gap={3}
					mb={4}>
					{card.fields.settings.map(f => {
						const choices = choicesOf(f);
						return (
							<Box key={f.key}>
								<Label>{f.label}</Label>
								{f.kind === 'select' ? (
									<Dropdown
										size='sm'
										value={String(settings[f.key] ?? '')}
										onChange={v => setSettings(s => ({ ...s, [f.key]: v }))}
										items={choices}
										placeholder={choices.length ? 'Choose' : 'Save and test the keys first'}
									/>
								) : (
									<Input
										size='sm'
										type={f.kind === 'number' ? 'number' : 'text'}
										value={settings[f.key] ?? ''}
										placeholder={f.placeholder}
										onChange={e => setSettings(s => ({ ...s, [f.key]: f.kind === 'number' ? Number(e.target.value) : e.target.value }))}
									/>
								)}
								<Help>{f.helper}</Help>
							</Box>
						);
					})}
				</Grid>
			)}

			{conn?.webhook?.url && (
				<Box
					mb={4}
					p={3}
					bg='bg.muted'
					rounded='md'>
					<Label helper={`Paste this in ${card.name}'s webhook page so parcels update by themselves. Refresh on the order works without it.`}>
						Webhook address
					</Label>
					<CopyValue value={conn.webhook.url} />
					{conn.webhook.secret && (
						<Box mt={2}>
							<Label>Webhook secret / token</Label>
							<CopyValue
								value={conn.webhook.secret}
								display='••••••••••••'
							/>
						</Box>
					)}
					<Text
						fontSize='xs'
						color='fg.muted'
						mt={2}>
						{conn.webhook.lastAt ? `Last update from ${card.name}: ${new Date(conn.webhook.lastAt).toLocaleString()}` : `No update from ${card.name} yet.`}
						{conn.webhook.refusedCalls ? ` ${conn.webhook.refusedCalls} unsigned call(s) refused.` : ''}
					</Text>
					{card.links?.webhook && (
						<Link
							href={card.links.webhook}
							target='_blank'
							rel='noreferrer'
							fontSize='xs'
							color='fg.muted'>
							Open {card.name}&apos;s webhook page <ExternalLink size={11} />
						</Link>
					)}
				</Box>
			)}

			{card.warnings?.map(w => (
				<Text
					key={w}
					fontSize='xs'
					color='orange.600'
					mb={2}>
					{w}
				</Text>
			))}

			<Flex
				gap={2}
				wrap='wrap'>
				<Button
					size='sm'
					loading={saving.isLoading}
					disabled={!conn && missing.length > 0}
					onClick={onSave}>
					{conn ? 'Save' : 'Connect'}
				</Button>
				{conn && (
					<Button
						size='sm'
						variant='outline'
						loading={testing.isLoading}
						onClick={onTest}>
						<RefreshCw size={14} /> Test again
					</Button>
				)}
				{conn && (
					<Button
						size='sm'
						variant='ghost'
						colorPalette='red'
						onClick={() => setRemoving(true)}>
						Disconnect
					</Button>
				)}
			</Flex>

			<PromptDialog
				open={removing}
				onClose={() => setRemoving(false)}
				onConfirm={onDisconnect}
				title={`Disconnect ${card.name}?`}
				description='Its keys are deleted from the panel. Parcels already sent stay on their orders; new ones can’t be sent until you connect again.'
				loading={disconnecting.isLoading}
			/>
		</Box>
	);
};

const CouriersPage: FC = () => {
	const { data, isLoading, isError } = useHkCouriersQuery();
	return (
		<Layout
			title='Couriers'
			path='couriers'>
			<Text
				color='fg.muted'
				fontSize='sm'
				mb={5}
				maxW='720px'>
				Connect HK&apos;s own courier accounts. Once a courier is connected, an order&apos;s page can send the parcel straight to it, and its status
				updates on the order.
			</Text>
			{isLoading ? (
				<Text color='fg.muted'>Loading…</Text>
			) : isError ? (
				<Text color='red.500'>Couriers could not be loaded.</Text>
			) : (
				<Flex
					direction='column'
					gap={4}
					maxW='900px'>
					{(data?.couriers || []).map(c => (
						<CourierBox
							key={c.id}
							card={c}
						/>
					))}
				</Flex>
			)}
		</Layout>
	);
};

export default CouriersPage;
