import React from 'react';
import { CampusConnectApp } from './campus-connect/components/CampusConnectApp.tsx';
import { AuthProvider } from './campus-connect/context/AuthContext.tsx';

export default function App() {
  return (
    <AuthProvider>
      <CampusConnectApp />
    </AuthProvider>
  );
}
