// src/components/ApplicationForm.js
import React, { useState, useEffect } from 'react';
import { jobAPI } from '../services/api';

const ApplicationForm = ({ job, onBack, onSuccess }) => {
  const [step, setStep] = useState('upload'); // 'upload' or 'form'
  const [formData, setFormData] = useState({
    job: job.id,
    full_name: '',
    email: '',
    phone: '',
    current_position: '',
    company: '',
    years_of_experience: 0,
    skills: '',
    education: '',
    cover_letter: '',
    linkedin_url: '',
    portfolio_url: '',
  });
  
  const [resume, setResume] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parsingProgress, setParsingProgress] = useState(0);
  const [parsingStage, setParsingStage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [experienceList, setExperienceList] = useState([]);

  // Simulate progress for better UX
  useEffect(() => {
    if (parsing) {
      setParsingProgress(0);
      setParsingStage('Uploading resume...');
      
      const stages = [
        { progress: 15, message: 'Uploading resume...', duration: 500 },
        { progress: 30, message: 'Extracting text from document...', duration: 1000 },
        { progress: 50, message: 'Analyzing content with AI...', duration: 2000 },
        { progress: 70, message: 'Identifying personal information...', duration: 1500 },
        { progress: 85, message: 'Processing work experience...', duration: 1000 },
        { progress: 95, message: 'Finalizing data extraction...', duration: 500 },
      ];

      let currentStageIndex = 0;
      
      const progressInterval = setInterval(() => {
        if (currentStageIndex < stages.length) {
          const stage = stages[currentStageIndex];
          setParsingProgress(stage.progress);
          setParsingStage(stage.message);
          currentStageIndex++;
        }
      }, 800);

      return () => clearInterval(progressInterval);
    }
  }, [parsing]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(pdf|doc|docx)$/i)) {
      alert('Please upload a PDF or DOCX file');
      return;
    }

    setResume(file);
    setParsing(true);

    try {
      console.log('Uploading resume:', file.name);
      const parsedData = await jobAPI.parseResume(file);
      console.log('Parsed data received:', parsedData);
      
      // Set to 100% when complete
      setParsingProgress(100);
      setParsingStage('Parsing complete!');
      
      // Wait a moment to show completion
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Update form with parsed data
      setFormData(prev => ({
        ...prev,
        full_name: parsedData.full_name || prev.full_name,
        email: parsedData.email || prev.email,
        phone: parsedData.phone || prev.phone,
        current_position: parsedData.current_position || prev.current_position,
        company: parsedData.company || prev.company,
        years_of_experience: parsedData.years_of_experience || prev.years_of_experience,
        skills: parsedData.skills || prev.skills,
        education: parsedData.education || prev.education,
      }));
      
      // Store experience list
      if (parsedData.experience_list && parsedData.experience_list.length > 0) {
        setExperienceList(parsedData.experience_list);
      }
      
      // Move to form step
      setStep('form');
    } catch (error) {
      console.error('Error parsing resume:', error);
      
      // Check if it's a rate limit error
      if (error.message.includes('rate limit') || error.message.includes('quota')) {
        alert(
          '⚠️ API Rate Limit Reached\n\n' +
          'The free tier of Gemini API has a limit of 20 requests per day.\n\n' +
          'Options:\n' +
          '1. Wait a few minutes and try again\n' +
          '2. Fill the form manually (you can still submit)\n' +
          '3. Upgrade your Gemini API plan for higher limits\n\n' +
          'Your resume has been uploaded and you can proceed to fill the form manually.'
        );
      } else {
        alert(
          `⚠️ Resume Parsing Failed\n\n${error.message}\n\n` +
          'Don\'t worry! You can still fill the form manually and submit your application.'
        );
      }
      
      // Move to form anyway so user can fill manually
      setStep('form');
    } finally {
      setParsing(false);
      setParsingProgress(0);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'years_of_experience' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = async () => {
    if (!resume) {
      alert('Please upload your resume');
      return;
    }

    if (!formData.full_name || !formData.email || !formData.phone) {
      alert('Please fill in all required fields (Name, Email, Phone)');
      return;
    }

    setSubmitting(true);

    try {
      const applicationData = {
        ...formData,
        resume: resume
      };
      
      await jobAPI.submitApplication(applicationData);
      onSuccess();
    } catch (error) {
      console.error('Error submitting application:', error);
      alert(`Failed to submit application: ${error.message}\n\nPlease try again.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToUpload = () => {
    setStep('upload');
    setResume(null);
  };

  const inputStyle = {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '0.375rem',
    fontSize: '1rem',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '0.5rem',
    fontWeight: '500',
    color: '#374151'
  };

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '0.5rem',
      padding: '2rem',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      maxWidth: '900px',
      margin: '0 auto'
    }}>
      <button
        onClick={onBack}
        style={{
          marginBottom: '1.5rem',
          color: '#2563eb',
          background: 'none',
          border: 'none',
          fontSize: '1rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}
      >
        ← Back to Jobs
      </button>

      <h2 style={{ 
        fontSize: '1.875rem', 
        fontWeight: '600', 
        marginBottom: '0.5rem',
        color: '#111827'
      }}>
        Apply for {job.title}
      </h2>
      <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
        {job.department} • {job.location}
      </p>

      {/* Step Indicator */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: '2rem',
        gap: '1rem'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: step === 'upload' ? '#2563eb' : '#10b981',
          fontWeight: '500'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: step === 'upload' ? '#2563eb' : '#10b981',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.875rem'
          }}>
            {step === 'form' ? '✓' : '1'}
          </div>
          Upload Resume
        </div>
        
        <div style={{
          width: '60px',
          height: '2px',
          backgroundColor: step === 'form' ? '#10b981' : '#d1d5db'
        }} />
        
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: step === 'form' ? '#2563eb' : '#9ca3af',
          fontWeight: '500'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: step === 'form' ? '#2563eb' : '#e5e7eb',
            color: step === 'form' ? 'white' : '#6b7280',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.875rem'
          }}>
            2
          </div>
          Complete Application
        </div>
      </div>

      {/* Upload Step */}
      {step === 'upload' && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '500px',
            textAlign: 'center'
          }}>
            {!parsing && (
              <>
                <div style={{
                  fontSize: '4rem',
                  marginBottom: '1rem'
                }}>
                  📄
                </div>
                
                <h3 style={{
                  fontSize: '1.5rem',
                  fontWeight: '600',
                  marginBottom: '0.5rem',
                  color: '#111827'
                }}>
                  Upload Your Resume
                </h3>
                
                <p style={{
                  color: '#6b7280',
                  marginBottom: '2rem',
                  lineHeight: '1.5'
                }}>
                  Our AI will automatically extract your information and fill the application form for you. 
                  You can review and edit before submitting.
                </p>

                <div style={{
                  backgroundColor: '#eff6ff',
                  padding: '2rem',
                  borderRadius: '0.75rem',
                  border: '2px dashed #2563eb',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = '#1d4ed8'}
                onMouseLeave={e => e.currentTarget.style.borderColor = '#2563eb'}
                >
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    disabled={parsing}
                    style={{ display: 'none' }}
                    id="resume-upload"
                  />
                  
                  <label
                    htmlFor="resume-upload"
                    style={{
                      cursor: 'pointer',
                      display: 'block'
                    }}
                  >
                    <div style={{
                      fontSize: '2rem',
                      marginBottom: '1rem'
                    }}>
                      ⬆️
                    </div>
                    <p style={{
                      color: '#2563eb',
                      fontWeight: '600',
                      fontSize: '1.125rem',
                      marginBottom: '0.5rem'
                    }}>
                      Click to upload or drag and drop
                    </p>
                    <p style={{
                      color: '#6b7280',
                      fontSize: '0.875rem'
                    }}>
                      PDF or DOCX (Max 10MB)
                    </p>
                  </label>
                </div>
              </>
            )}

            {parsing && (
              <div style={{
                backgroundColor: '#f9fafb',
                padding: '3rem 2rem',
                borderRadius: '0.75rem',
                border: '1px solid #e5e7eb'
              }}>
                <div style={{
                  fontSize: '3rem',
                  marginBottom: '2rem',
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                }}>
                </div>

                {/* Percentage */}
                <div style={{
                  fontSize: '3rem',
                  fontWeight: '700',
                  color: '#2563eb',
                  marginBottom: '0.75rem'
                }}>
                  {parsingProgress}%
                </div>

                {/* Current Stage */}
                <p style={{
                  color: '#6b7280',
                  fontSize: '1rem',
                  fontWeight: '500',
                  marginBottom: '1.5rem'
                }}>
                  {parsingStage}
                </p>

                {/* Progress Bar */}
                <div style={{
                  width: '100%',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '9999px',
                  height: '8px',
                  marginBottom: '1.5rem',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${parsingProgress}%`,
                    backgroundColor: '#2563eb',
                    height: '100%',
                    borderRadius: '9999px',
                    transition: 'width 0.5s ease-in-out'
                  }} />
                </div>

                {/* Loading Dots */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}>
                  {[0, 1, 2].map(i => (
                    <div
                      key={i}
                      style={{
                        width: '8px',
                        height: '8px',
                        backgroundColor: '#2563eb',
                        borderRadius: '50%',
                        animation: `bounce 1.4s infinite ease-in-out`,
                        animationDelay: `${i * 0.16}s`
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {resume && !parsing && (
              <div style={{
                marginTop: '1rem',
                padding: '1rem',
                backgroundColor: '#f0fdf4',
                borderRadius: '0.5rem',
                border: '1px solid #86efac'
              }}>
                <p style={{
                  color: '#10b981',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}>
                  ✓ {resume.name}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Form Step */}
      {step === 'form' && (
        <div>
          {/* Resume Info Bar */}
          <div style={{
            backgroundColor: '#f0fdf4',
            padding: '1rem',
            borderRadius: '0.5rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #86efac'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span style={{ fontSize: '1.25rem' }}>✓</span>
              <span style={{ color: '#10b981', fontWeight: '500' }}>
                Resume Parsed: {resume?.name}
              </span>
            </div>
            <button
              onClick={handleBackToUpload}
              style={{
                color: '#2563eb',
                background: 'none',
                border: 'none',
                fontSize: '0.875rem',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Upload Different Resume
            </button>
          </div>

          <p style={{
            backgroundColor: '#fffbeb',
            color: '#92400e',
            padding: '1rem',
            borderRadius: '0.5rem',
            marginBottom: '2rem',
            border: '1px solid #fcd34d',
            fontSize: '0.875rem'
          }}>
            📝 Please review and complete the information below. Some fields may need manual entry.
          </p>

          {/* Personal Information */}
          <div style={{ 
            display: 'grid', 
            gap: '1.5rem', 
            gridTemplateColumns: '1fr 1fr' 
          }}>
            <div>
              <label style={labelStyle}>Full Name *</label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                style={inputStyle}
                placeholder="John Doe"
              />
            </div>

            <div>
              <label style={labelStyle}>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                style={inputStyle}
                placeholder="john.doe@example.com"
              />
            </div>

            <div>
              <label style={labelStyle}>Phone *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                style={inputStyle}
                placeholder="+1 234 567 8900"
              />
            </div>

            <div>
              <label style={labelStyle}>Years of Experience *</label>
              <input
                type="number"
                name="years_of_experience"
                value={formData.years_of_experience}
                onChange={handleChange}
                min="0"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Current Position</label>
              <input
                type="text"
                name="current_position"
                value={formData.current_position}
                onChange={handleChange}
                style={inputStyle}
                placeholder="Senior Software Engineer"
              />
            </div>

            <div>
              <label style={labelStyle}>Current Company</label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                style={inputStyle}
                placeholder="Tech Corp"
              />
            </div>
          </div>

          {/* Professional Details */}
          <div style={{ marginTop: '1.5rem' }}>
            <label style={labelStyle}>Skills</label>
            <input
              type="text"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="e.g., Python, React, Django, PostgreSQL"
              style={inputStyle}
            />
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <label style={labelStyle}>Education</label>
            <input
              type="text"
              name="education"
              value={formData.education}
              onChange={handleChange}
              placeholder="e.g., Bachelor's in Computer Science from MIT"
              style={inputStyle}
            />
          </div>

          {/* Work Experience Section */}
          {experienceList.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                marginBottom: '1rem',
                color: '#111827'
              }}>
                Work Experience
              </h3>
              <div style={{
                backgroundColor: '#f9fafb',
                borderRadius: '0.5rem',
                padding: '1.5rem',
                border: '1px solid #e5e7eb'
              }}>
                {experienceList.map((exp, index) => (
                  <div
                    key={index}
                    style={{
                      marginBottom: index < experienceList.length - 1 ? '1.5rem' : '0',
                      paddingBottom: index < experienceList.length - 1 ? '1.5rem' : '0',
                      borderBottom: index < experienceList.length - 1 ? '1px solid #e5e7eb' : 'none'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'start',
                      marginBottom: '0.5rem'
                    }}>
                      <div>
                        <h4 style={{
                          fontSize: '1rem',
                          fontWeight: '600',
                          color: '#111827',
                          marginBottom: '0.25rem'
                        }}>
                          {exp.job_title}
                        </h4>
                        <p style={{
                          fontSize: '0.875rem',
                          color: '#2563eb',
                          fontWeight: '500'
                        }}>
                          {exp.company}
                        </p>
                      </div>
                      {exp.duration && (
                        <span style={{
                          fontSize: '0.875rem',
                          color: '#6b7280',
                          backgroundColor: '#f3f4f6',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.375rem'
                        }}>
                          {exp.duration}
                        </span>
                      )}
                    </div>
                    {exp.description && (
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#4b5563',
                        lineHeight: '1.5',
                        marginTop: '0.5rem'
                      }}>
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/*Why You applied for this post*/}
          <div style={{ marginTop: '1.5rem' }}>
            <label style={labelStyle}>Why You applied for this post</label>
            <textarea
              name="cover_letter"
              value={formData.cover_letter}
              onChange={handleChange}
              rows="6"
              placeholder="Tell us why you're a great fit for this role..."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              marginTop: '2rem',
              width: '100%',
              backgroundColor: submitting ? '#9ca3af' : '#2563eb',
              color: 'white',
              padding: '1rem',
              borderRadius: '0.375rem',
              border: 'none',
              fontSize: '1.125rem',
              fontWeight: '600',
              cursor: submitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={e => !submitting && (e.currentTarget.style.backgroundColor = '#1d4ed8')}
            onMouseLeave={e => !submitting && (e.currentTarget.style.backgroundColor = '#2563eb')}
          >
            {submitting ? 'Submitting Application...' : 'Submit Application'}
          </button>
        </div>
      )}

      {/* Add keyframe animations */}
      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        
        @keyframes bounce {
          0%, 80%, 100% {
            transform: scale(0);
          }
          40% {
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
};

export default ApplicationForm;