import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import './CSS/OrganizationContext.css';

const OrganizationContext = createContext(null);

export const OrganizationProvider = ({ children }) => {
  const { organization: authOrg, user } = useAuth();
  const [selectedOrganization, setSelectedOrganization] = useState(null);

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') {
      setSelectedOrganization(null);
    } else {
      setSelectedOrganization(authOrg || null);
    }
  }, [authOrg, user]);

  const value = useMemo(
    () => ({
      activeOrganization: selectedOrganization || authOrg || null,
      setActiveOrganization: setSelectedOrganization,
    }),
    [selectedOrganization, authOrg]
  );

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
};

export const useOrganization = () => {
  const ctx = useContext(OrganizationContext);
  if (!ctx) {
    throw new Error('useOrganization must be used inside an OrganizationProvider');
  }
  return ctx;
};

export default OrganizationContext;
