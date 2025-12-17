// src/components/JobList.js
import React, { useState } from 'react';

const JobCard = ({ job, onApply }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      style={{
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        padding: '1.5rem',
        boxShadow: isHovered 
          ? '0 4px 6px rgba(0,0,0,0.1)' 
          : '0 1px 3px rgba(0,0,0,0.1)',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
        transition: 'all 0.2s',
        cursor: 'pointer',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h3 style={{ 
        fontSize: '1.25rem', 
        fontWeight: '600', 
        marginBottom: '0.5rem',
        color: '#111827'
      }}>
        {job.title}
      </h3>
      
      <div style={{ 
        display: 'flex', 
        gap: '1rem', 
        marginBottom: '1rem', 
        fontSize: '0.875rem', 
        color: '#6b7280' 
      }}>
        <span>📍 {job.location}</span>
        <span>🏢 {job.department}</span>
      </div>
      
      <p style={{ 
        color: '#4b5563', 
        marginBottom: '1rem', 
        lineHeight: '1.5' 
      }}>
        {job.description.substring(0, 150)}...
      </p>
      
      <button
        onClick={() => onApply(job)}
        style={{
          width: '100%',
          backgroundColor: '#2563eb',
          color: 'white',
          padding: '0.75rem',
          borderRadius: '0.375rem',
          border: 'none',
          fontSize: '1rem',
          fontWeight: '500',
          cursor: 'pointer',
          transition: 'background-color 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#1d4ed8'}
        onMouseLeave={e => e.currentTarget.style.backgroundColor = '#2563eb'}
      >
        Apply Now
      </button>
    </div>
  );
};

const JobList = ({ jobs, loading, onApply }) => {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ 
          fontSize: '1.125rem', 
          color: '#6b7280',
          animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
        }}>
          Loading jobs...
        </div>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '3rem',
        backgroundColor: 'white',
        borderRadius: '0.5rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <p style={{ fontSize: '1.125rem', color: '#6b7280' }}>
          No jobs available at the moment.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ 
        fontSize: '1.5rem', 
        fontWeight: '600', 
        marginBottom: '1.5rem',
        color: '#111827'
      }}>
        Available Positions ({jobs.length})
      </h2>
      <div style={{
        display: 'grid',
        gap: '1.5rem',
        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))'
      }}>
        {jobs.map(job => (
          <JobCard key={job.id} job={job} onApply={onApply} />
        ))}
      </div>
    </div>
  );
};

export default JobList;