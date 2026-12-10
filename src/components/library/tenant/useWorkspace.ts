'use client';

import { useGetSelfQuery } from '../store';
import { APP_NAME, COMPANY_SLUG } from '../config/lib/constants/panel';
import type { OrgRef, TenantProject } from '../store/services/tenantApi';
import { can } from './can';

/**
 * Where the panel is working. HK Lifestyle is one company, not a tenant panel: there is no organization to switch
 * and no project in the address, so the "project" is always the one company, built from `auth/self` (the admin
 * and their permissions, plus the company's name from `organization`). The tenant panel's shape is kept so the
 * shared screens (Layout, record pages, search) read it unchanged.
 *
 * `permissions`: what the server sends; when it sends none the admin is treated as full access (the server checks
 * every request anyway).
 */
export const useWorkspace = ({ skip = false }: { skip?: boolean } = {}) => {
	const { data: self, isLoading, isFetching } = useGetSelfQuery({}, { skip });
	const permissions: string[] = Array.isArray(self?.permissions) && self.permissions.length ? self.permissions : ['*'];
	const organization = self?.organization || (self ? { _id: COMPANY_SLUG, name: APP_NAME } : null);
	const project: TenantProject | null = self
		? ({
				_id: COMPANY_SLUG,
				name: organization?.name || APP_NAME,
				slug: COMPANY_SLUG,
				publicSlug: COMPANY_SLUG,
				type: 'accounting',
				isActive: true,
				permissions,
				...(organization?.logo && { logo: organization.logo }),
		  } as TenantProject)
		: null;
	return {
		self,
		isLoading,
		isFetching,
		organization,
		organizations: [] as OrgRef[],
		role: self?.role || null,
		permissions,
		can: (key: string) => can(permissions, key),
		projects: project ? [project] : [],
		project,
		staleProject: false,
		projectElsewhere: null,
	};
};

/** One company: opening a "project" is going to its page. */
export const openProject = (_slug: string, page = '') => {
	window.location.href = page || '/';
};

/** One company: there is no organization to go back to. */
export const leaveProject = (to = '/') => {
	window.location.href = to;
};

export const useOpenAnyProject = () => ({ open: async (_orgId: string, slug: string, page = '') => openProject(slug, page), opening: null as any });
