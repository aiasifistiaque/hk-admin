'use client';

import { ComponentType } from 'react';

/**
 * Sidebar items that open a dialog instead of a page, by the item's `path`.
 * SidebarItem opens the dialog in place. None in this app (the tenant panel
 * has Panel theme).
 */
export const SIDEBAR_MODALS: Partial<Record<string, ComponentType<{ open: boolean; onClose: () => void }>>> = {};
