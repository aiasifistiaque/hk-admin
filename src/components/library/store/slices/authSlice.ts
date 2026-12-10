'use client';

import { REFRESH_TOKEN, TOKEN_NAME } from '../..';
import { COMMERCE_PROJECT_KEY, DEMO_KEY, HOME, IS_COMMERCE_PANEL, demoSession, rememberProject } from '../../config/lib/constants/panel';
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type AuthStateType = {
	token: string | null;
	loggedIn: boolean;
};

type LoginPayloadType = {
	token: string;
	refreshToken?: string;
	/** The commerce panel's sign-in answers with the store login's project. */
	project?: { publicSlug?: string };
};

// Define the initial state
const initialState: AuthStateType = {
	token:
		typeof window !== 'undefined' && localStorage.getItem(TOKEN_NAME) != null
			? localStorage.getItem(TOKEN_NAME)
			: null,
	loggedIn: typeof window !== 'undefined' && localStorage.getItem(TOKEN_NAME) !== null,
};
export const authSlice = createSlice({
	name: 'auth',
	initialState: initialState,
	reducers: {
		logout: (state): void => {
			localStorage.setItem(TOKEN_NAME, 'null');
			localStorage.setItem(REFRESH_TOKEN, 'null');
			state.token = null;
			state.loggedIn = false;
			rememberProject(null);
			localStorage.removeItem(COMMERCE_PROJECT_KEY);
			// A demo visit ends on "Your demo has ended", which opens the same link again (DEMO_LOGINS.md D4).
			void (document.location.href = IS_COMMERCE_PANEL && demoSession() ? '/demo' : '/auth/login');
		},
		login: (state, action: PayloadAction<LoginPayloadType>): void => {
			const { token, project }: LoginPayloadType = action.payload;
			state.token = token;
			state.loggedIn = true;
			localStorage.setItem(TOKEN_NAME, token);
			localStorage.removeItem(DEMO_KEY);
			// Straight into the store (the commerce panel works in one project only).
			const slug = project?.publicSlug;
			// The project is the login's own; addresses never carry it (panel.ts getProjectSlug).
			if (slug) {
				localStorage.setItem(COMMERCE_PROJECT_KEY, slug);
				rememberProject(slug);
			}
			void (document.location.href = HOME);
		},
		refresh: (state, action: PayloadAction<string>): void => {
			localStorage.setItem(TOKEN_NAME, action.payload);
			state.token = action.payload;
			state.loggedIn = true;
		},
	},
});

export const { login, logout, refresh: refreshAuth } = authSlice.actions;

export default authSlice.reducer;
