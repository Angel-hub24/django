"""
Resume Parser using LangChain with Gemini (Google AI)
Supports PDF, DOCX, and TXT files
"""

import os
import re
import json
import traceback
from typing import List, Optional
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
import PyPDF2
from docx import Document
import google.generativeai as genai


# Pydantic models for structured output
class Education(BaseModel):
    degree: str = Field(description="Degree or qualification name")
    institution: str = Field(description="Name of educational institution")
    year: Optional[str] = Field(default=None, description="Year of completion or duration")
    field: Optional[str] = Field(default=None, description="Field of study")


class Experience(BaseModel):
    job_title: str = Field(description="Job title or position")
    company: str = Field(description="Company name")
    duration: Optional[str] = Field(default=None, description="Duration of employment")
    description: Optional[str] = Field(default=None, description="Brief description of responsibilities")


class ResumeData(BaseModel):
    full_name: Optional[str] = Field(default=None, description="Full name of the candidate")
    age: Optional[int] = Field(default=None, description="Age of the candidate if mentioned")
    gender: Optional[str] = Field(default=None, description="Gender of the candidate if mentioned")
    education: List[Education] = Field(default_factory=list, description="List of educational qualifications")
    experience: List[Experience] = Field(default_factory=list, description="List of work experiences")
    skills: List[str] = Field(default_factory=list, description="List of skills")
    total_years_of_experience: Optional[float] = Field(default=None, description="Total years of work experience (sum of all experiences)")


class ResumeParser:
    def __init__(self, api_key: str, model_name: str = "gemini-2.5-flash"):
        """
        Initialize the resume parser with Gemini API key
        
        Args:
            api_key: Google API key for Gemini
            model_name: Gemini model to use
        """
        self.api_key = api_key
        self.model_name = model_name
        
        # Configure Gemini directly
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel(model_name)
        
        print(f"✓ Initialized Gemini model: {model_name}")
    
    def calculate_years_from_duration(self, duration: str) -> float:
        """
        Calculate years from duration string
        Examples: "2 years", "1.5 years", "6 months", "2019-2022"
        """
        if not duration:
            return 0.0
        
        duration = duration.lower()
        
        # Pattern 1: "X years Y months"
        years_match = re.search(r'(\d+\.?\d*)\s*years?', duration)
        months_match = re.search(r'(\d+)\s*months?', duration)
        
        total_years = 0.0
        
        if years_match:
            total_years += float(years_match.group(1))
        
        if months_match:
            total_years += float(months_match.group(1)) / 12.0
        
        # Pattern 2: Date ranges like "2020-2023" or "2019 - 2022"
        if total_years == 0.0:
            date_pattern = r'(\d{4})\s*[-–]\s*(\d{4})'
            date_match = re.search(date_pattern, duration)
            if date_match:
                start_year = int(date_match.group(1))
                end_year = int(date_match.group(2))
                total_years = end_year - start_year
        
        return round(total_years, 1)
    
    def calculate_total_experience(self, experiences: List[Experience]) -> float:
        """
        Calculate total years of experience from all experience entries
        """
        total = 0.0
        print("\n  Calculating individual experiences:")
        for exp in experiences:
            if exp.duration:
                years = self.calculate_years_from_duration(exp.duration)
                total += years
                print(f"    • {exp.duration} = {years} years")
        
        return round(total, 1)
    
    def read_pdf(self, file_path: str) -> str:
        """Extract text from PDF file"""
        text = ""
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                text += page.extract_text()
        return text
    
    def read_docx(self, file_path: str) -> str:
        """Extract text from DOCX file"""
        doc = Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text
    
    def read_txt(self, file_path: str) -> str:
        """Extract text from TXT file"""
        with open(file_path, 'r', encoding='utf-8') as file:
            text = file.read()
        return text
    
    def read_file(self, file_path: str) -> str:
        """Read file based on extension"""
        ext = os.path.splitext(file_path)[1].lower()
        
        if ext == '.pdf':
            return self.read_pdf(file_path)
        elif ext == '.docx':
            return self.read_docx(file_path)
        elif ext == '.txt':
            return self.read_txt(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}")
    
    def parse_resume(self, file_path: str) -> ResumeData:
        """
        Parse resume from file using Gemini
        
        Args:
            file_path: Path to the resume file
            
        Returns:
            ResumeData object with parsed information
        """
        # Read file content
        print(f"Reading file: {file_path}")
        resume_text = self.read_file(file_path)
        print(f"✓ Extracted {len(resume_text)} characters")
        
        # Create prompt
        prompt = f"""
You are an expert resume parser. Extract the following information from the resume and return ONLY a valid JSON object.

Resume Content:
{resume_text}

Extract and return ONLY a JSON object with this exact structure (no markdown, no code blocks, just pure JSON):
{{
    "full_name": "candidate's full name or null",
    "age": age as integer or null,
    "gender": "gender or null",
    "education": [
        {{
            "degree": "degree name",
            "institution": "institution name",
            "year": "year or duration",
            "field": "field of study"
        }}
    ],
    "experience": [
        {{
            "job_title": "job title",
            "company": "company name",
            "duration": "duration (e.g., 2019-2022 or 3 years)",
            "description": "brief description"
        }}
    ],
    "skills": ["skill1", "skill2", "skill3"]
}}

Important: Return ONLY the JSON object, nothing else. Make sure to include duration in YYYY-YYYY format for experiences.
"""
        
        print("Sending request to Gemini...")
        
        # Generate response
        response = self.model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                temperature=0,
                max_output_tokens=8192,
            )
        )
        
        print("✓ Received response from Gemini")
        
        # Extract JSON from response
        result_text = response.text.strip()
        
        # Remove markdown code blocks if present
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
        result_text = result_text.strip()
        
        # Parse JSON
        try:
            parsed_json = json.loads(result_text)
            parsed_data = ResumeData(**parsed_json)
            print("✓ Successfully parsed resume data")
            
            # Calculate total experience from individual durations
            if parsed_data.experience:
                calculated_total = self.calculate_total_experience(parsed_data.experience)
                parsed_data.total_years_of_experience = calculated_total
                print(f"\n✓ Total calculated experience: {calculated_total} years")
            
            return parsed_data
        except json.JSONDecodeError as e:
            print(f"Error parsing JSON: {e}")
            print(f"Response was: {result_text[:500]}...")
            raise
        except Exception as e:
            print(f"Error creating ResumeData: {e}")
            raise


def test_api_key(api_key: str):
    """Test if the API key works"""
    try:
        genai.configure(api_key=api_key)
        models = genai.list_models()
        print("\n✓ API Key is valid!")
        return True
    except Exception as e:
        print(f"\n✗ API Key test failed: {e}")
        return False


# Example usage
if __name__ == "__main__":
    
    # Step 1: Set your API key
    API_KEY = "AIzaSyDYJX6cqakWKyf_sWoFuioQ3YPXBOuTjxc"  # Replace with your actual API key
    
    # Step 2: Test the API key first
    print("Testing API key...")
    if not test_api_key(API_KEY):
        print("\n⚠ Please check your API key and try again")
        print("Get your API key from: https://aistudio.google.com/app/apikey")
        exit(1)
    
    # Step 3: Choose a model
    MODEL_NAME = "gemini-2.5-flash"
    
    # Step 4: Initialize parser
    parser = ResumeParser(api_key=API_KEY, model_name=MODEL_NAME)
    
    # Step 5: Parse a resume
    resume_file = r"C:\Users\mariy\Downloads\ProfessionalModerCVResume.pdf"  # Change this to your resume path
    
    try:
        print(f"\n{'='*60}")
        print("Starting resume parsing...")
        print(f"{'='*60}\n")
        
        parsed_data = parser.parse_resume(resume_file)
        
        print(f"\n{'='*60}")
        print("=== PARSED RESUME DATA ===")
        print(f"{'='*60}\n")
        
        print(f"Name: {parsed_data.full_name}")
        print(f"Age: {parsed_data.age}")
        print(f"Gender: {parsed_data.gender}")
        
        if parsed_data.total_years_of_experience:
            print(f"Total Years of Experience: {parsed_data.total_years_of_experience} years")
        else:
            print("Total Years of Experience: Not specified")
        
        print("\n--- Education ---")
        for edu in parsed_data.education:
            print(f"  • {edu.degree} from {edu.institution} ({edu.year})")
            if edu.field:
                print(f"    Field: {edu.field}")
        
        print("\n--- Experience ---")
        for exp in parsed_data.experience:
            print(f"  • {exp.job_title} at {exp.company}")
            if exp.duration:
                print(f"    Duration: {exp.duration}")
            if exp.description:
                print(f"    Description: {exp.description[:100]}...")
        
        print("\n--- Skills ---")
        for skill in parsed_data.skills:
            print(f"  • {skill}")
        
        # Save as JSON
        print(f"\n{'='*60}")
        print("JSON Output:")
        print(f"{'='*60}")
        print(parsed_data.model_dump_json(indent=2))
        
    except FileNotFoundError:
        print(f"\n✗ Error: File not found: {resume_file}")
        print("Please update the 'resume_file' variable with the correct path")
    except Exception as e:
        print(f"\n✗ Error parsing resume: {e}")
        traceback.print_exc()