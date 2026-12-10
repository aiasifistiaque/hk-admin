'use client';
import { VInput, VPassword, useCustomToast, useLgoinMutation, useAppDispatch, login, LoginContainer } from '@/components/library';
import { Box } from '@chakra-ui/react';
import { SIGNED_OUT_KEY } from '@/components/provider/SessionGuard';

import React, { FC, ChangeEvent, useState, useEffect } from 'react';

type FormDataType = {
	email: string;
	password: string;
};

const LoginPage: FC<{}> = () => {
	const [formData, setFormData] = useState<FormDataType>({ email: '', password: '' });

	const [trigger, result] = useLgoinMutation();
	const dispatch = useAppDispatch();

	const { isError, isLoading, error } = result;
	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setFormData({ ...formData, [e.target.name]: e.target.value });
	};

	const handleSubmit = (e: any) => {
		e.preventDefault();
		trigger({ email: formData.email.trim().toLowerCase(), password: formData.password } as any);
	};

	// Sent here because this session was signed out elsewhere (SessionGuard): say so once, then forget it.
	const [signedOut, setSignedOut] = useState(false);
	useEffect(() => {
		try {
			if (sessionStorage.getItem(SIGNED_OUT_KEY)) {
				setSignedOut(true);
				sessionStorage.removeItem(SIGNED_OUT_KEY);
			}
		} catch {
			/* storage blocked */
		}
	}, []);

	// The server answers { token } with the "Bearer " already in it; the panel sends it as it is.
	useEffect(() => {
		if (result.isSuccess) dispatch(login(result.data as any));
	}, [isLoading]);

	useCustomToast({ isError, isLoading, error });

	return (
		<LoginContainer
			title='Sign in to HK Lifestyle'
			subtitle='Use the email and password of your admin account.'
			submitLabel='Sign in'
			isLoading={isLoading}
			handleSubmit={handleSubmit}
			footer='Forgot your password? Ask the company owner to reset it for you.'>
			{signedOut && (
				<Box
					role='status'
					px={3}
					py={2.5}
					borderRadius='lg'
					bg='orange.subtle'
					color='orange.fg'
					fontSize='13px'>
					You were signed out on this device — from another device, or by an administrator. Sign in again to continue.
				</Box>
			)}
			<VInput
				label='Email'
				isRequired
				size='md'
				type='email'
				autoComplete='username'
				autoCapitalize='none'
				spellCheck={false}
				autoFocus
				placeholder='you@company.com'
				value={formData.email}
				onChange={handleChange}
				name='email'
			/>
			<Box position='relative'>
				<VPassword
					label='Password'
					isRequired
					size='md'
					autoComplete='current-password'
					placeholder='Your password'
					value={formData.password}
					onChange={handleChange}
					name='password'
				/>
			</Box>
		</LoginContainer>
	);
};

export default LoginPage;
