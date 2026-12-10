'use client';

/**
 * The tenant panel's page rules (admin-only pages, project in the address, organization switching). HK Lifestyle is
 * one company with no projects, so there is nothing to guard here; the component stays so the root providers keep
 * their shape.
 */
const PanelGuard = () => null;

export default PanelGuard;
