// src/components/Header.js
import React from 'react';

const Header = () => {
  return (
    <header style={{
      backgroundColor: '#2563eb',
      color: 'white',
      padding: '1.5rem',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <h1 style={{ margin: 0, fontSize: '1.875rem', fontWeight: 'bold' }}>
          Job Application Portal
        </h1>
      </div>
    </header>
  );
};

export default Header;