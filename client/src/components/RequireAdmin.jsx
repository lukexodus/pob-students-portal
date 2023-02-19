import React from 'react';
import { Navigate } from "react-router-dom";

function RequireAdmin({ children }) {
    const user = JSON.parse(localStorage.getItem('user'));
  
    return (user && user.role === 'admin') ? (
      children
    ) : (
      <Navigate to="/auth" replace state={{ path: location.pathname, msg: "User needs to be an admin to access the page." }} />
    );
}

export default RequireAdmin
