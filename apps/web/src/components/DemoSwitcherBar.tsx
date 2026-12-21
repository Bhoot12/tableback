import React from 'react';

/**
 * Disabled on all customer, staff counter, and public pages to ensure strict role isolation.
 * Staff members must never see owner PINs, other businesses, or admin links.
 */
export const DemoSwitcherBar: React.FC = () => {
  return null;
};
