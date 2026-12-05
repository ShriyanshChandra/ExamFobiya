import React from 'react';
import { useAuth } from '../context/AuthContext';
import './RoleViewToggle.css';

/**
 * Admin-only view mode switch allowing real admins to preview the app
 * as a standard User or as an Admin without modifying their account role.
 */
const RoleViewToggle = ({ variant = 'topbar', onAfterToggle }) => {
  const { isActualAdmin, viewMode, toggleViewMode } = useAuth();

  if (!isActualAdmin) {
    return null;
  }

  const isAdminView = viewMode === 'admin';

  const handleToggle = () => {
    toggleViewMode();
    if (typeof onAfterToggle === 'function') {
      onAfterToggle();
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isAdminView}
      className={`role-view-toggle role-view-toggle--${variant} ${isAdminView ? 'is-admin-view' : 'is-user-view'}`}
      onClick={handleToggle}
      title="Switch between Admin view and User view without changing your account role"
      aria-label={`Preview mode: ${isAdminView ? 'Admin' : 'User'}. Activate to switch to ${isAdminView ? 'User' : 'Admin'} view.`}
    >
      <span className={`role-view-toggle-option is-admin ${isAdminView ? 'is-active' : ''}`}>
        Admin
      </span>
      <span className={`role-view-toggle-option is-user ${!isAdminView ? 'is-active' : ''}`}>
        User
      </span>
    </button>
  );
};

export default RoleViewToggle;
