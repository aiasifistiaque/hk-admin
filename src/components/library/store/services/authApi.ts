import mainApi, { routeTags } from './mainApi';
import { LoginBodyType, LoginPayloadType } from './types';

export const authApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		lgoin: builder.mutation<LoginPayloadType, LoginBodyType>({
			// The panel sign-in (backend panel/auth/login) also takes `username` and `app`
			// (docs/panel-users PU-08) — send what the form gives, not only email + password.
			query: ({ email, password }: any) => ({
				url: `auth/login`,
				method: 'POST',
				// HK's admin sign-in takes exactly { email, password } (the server's schema refuses other keys).
				body: { email, password },
			}),
			invalidatesTags: ['self'],
		}),
		register: builder.mutation<any, any>({
			query: body => ({
				url: `auth/register`,
				method: 'POST',
				body: body,
			}),
			invalidatesTags: ['self'],
		}),
		updatePassword: builder.mutation<any, any>({
			query: body => ({
				url: `auth/change-password`,
				method: 'PUT',
				body,
			}),
			invalidatesTags: ['self'],
		}),
		forgotPassword: builder.mutation<any, { email: string }>({
			query: body => ({
				url: `auth/forgot-password`,
				method: 'POST',
				body,
			}),
		}),
		resetPassword: builder.mutation<any, { token: string; password: string }>({
			query: ({ token, password }) => ({
				url: `auth/reset-password/${token}`,
				method: 'POST',
				body: { password },
			}),
		}),
		getSelf: builder.query<any, any>({
			query: () => `auth/self`,
			providesTags: ['self'],
		}),
		updateSelf: builder.mutation<any, any>({
			query: body => ({
				url: `auth/update/self`,
				method: 'PUT',
				body,
			}),
			invalidatesTags: ['self'],
		}),
		updatePreferences: builder.mutation<any, any>({
			query: ({ field, preferences }) => ({
				url: `auth/update/preferences`,
				method: 'PUT',
				body: { field, preferences },
			}),
			invalidatesTags: (result, error, { field, preferences }) => routeTags(field, 'self'),
		}),
	}),
	overrideExisting: false,
});

export const {
	useLgoinMutation,
	useGetSelfQuery,
	useUpdatePreferencesMutation,
	useRegisterMutation,
	useUpdatePasswordMutation,
	useUpdateSelfMutation,
	useForgotPasswordMutation,
	useResetPasswordMutation,
} = authApi;
export default authApi;
