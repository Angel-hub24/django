// src/App.js
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import JobList from './components/JobList';
import ApplicationForm from './components/ApplicationForm';
import { jobAPI } from './services/api';

function App() {
  const [view, setView] = useState('jobs');
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const data = await jobAPI.getAllJobs();
      setJobs(data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      alert(`Failed to load jobs: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (job) => {
    setSelectedJob(job);
    setView('application');
  };

  const handleApplicationSuccess = () => {
    alert('🎉 Application submitted successfully!\n\nWe will review your application and get back to you soon.');
    setView('jobs');
    setSelectedJob(null);
  };

  const handleBack = () => {
    setView('jobs');
    setSelectedJob(null);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      <Header />

      <main style={{ 
        maxWidth: '1200px', 
        margin: '2rem auto', 
        padding: '0 1rem' 
      }}>
        {view === 'jobs' && (
          <JobList 
            jobs={jobs} 
            loading={loading} 
            onApply={handleApply}
          />
        )}
        
        {view === 'application' && selectedJob && (
          <ApplicationForm 
            job={selectedJob}
            onBack={handleBack}
            onSuccess={handleApplicationSuccess}
          />
        )}
      </main>
    </div>
  );
}

export default App;