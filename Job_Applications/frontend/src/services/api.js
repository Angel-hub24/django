// src/services/api.js
const API_BASE_URL = 'http://localhost:8000/api';

export const jobAPI = {
  getAllJobs: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/jobs/`);
      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.status}`);
      }
      return response.json();
    } catch (error) {
      if (error.message.includes('Failed to fetch')) {
        throw new Error('Cannot connect to backend. Make sure Django server is running on http://localhost:8000');
      }
      throw error;
    }
  },
  
  parseResume: async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    
    try {
      const response = await fetch(`${API_BASE_URL}/forms/parse_resume/`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      if (error.message.includes('Failed to fetch')) {
        throw new Error('Cannot connect to backend. Make sure Django server is running on http://localhost:8000');
      }
      throw error;
    }
  },
  
  submitApplication: async (applicationData) => {
    const formData = new FormData();
    
    // Append all fields to FormData
    Object.keys(applicationData).forEach(key => {
      if (applicationData[key] !== null && applicationData[key] !== undefined) {
        formData.append(key, applicationData[key]);
      }
    });
    
    try {
      const response = await fetch(`${API_BASE_URL}/forms/`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to submit application: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      if (error.message.includes('Failed to fetch')) {
        throw new Error('Cannot connect to backend. Make sure Django server is running on http://localhost:8000');
      }
      throw error;
    }
  }
};