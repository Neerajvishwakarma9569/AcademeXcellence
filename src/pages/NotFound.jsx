import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './superadmin/CSS/NotFounds.css';

const NotFound = () => {
  const { isAuthenticated, user, getDefaultRouteForRole } = useAuth();
  const target = isAuthenticated ? getDefaultRouteForRole(user?.role) : '/login';

  return (
    <main className="notfound-page">
      <div className="notfound-code">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or may have been moved.</p>
      <Link to={target} className="notfound-btn">
        {isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}
      </Link>
    </main>
  );
};

export default NotFound;
