from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from .models import Job, JobApplication
from .serializers import JobSerializer, JobApplicationSerializer, ResumeParserSerializer
import os
import re
import json
import tempfile
from typing import List, Optional
from pydantic import BaseModel, Field
import PyPDF2
from docx import Document
import google.generativeai as genai
import traceback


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
    email: Optional[str] = Field(default=None, description="Email address")
    phone: Optional[str] = Field(default=None, description="Phone number")
    age: Optional[int] = Field(default=None, description="Age of the candidate if mentioned")
    gender: Optional[str] = Field(default=None, description="Gender of the candidate if mentioned")
    education: List[Education] = Field(default_factory=list, description="List of educational qualifications")
    experience: List[Experience] = Field(default_factory=list, description="List of work experiences")
    skills: List[str] = Field(default_factory=list, description="List of skills")
    total_years_of_experience: Optional[float] = Field(default=None, description="Total years of work experience")


class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.filter(is_active=True)
    serializer_class = JobSerializer


@method_decorator(csrf_exempt, name='dispatch')
class JobApplicationViewSet(viewsets.ModelViewSet):
    queryset = JobApplication.objects.all()
    serializer_class = JobApplicationSerializer
    parser_classes = (MultiPartParser, FormParser)
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Initialize Gemini API
        self.gemini_api_key = os.getenv('GEMINI_API_KEY', 'AIzaSyDHiemTZ61F-o4i6D4liBNU5GucAMlZnws')
        genai.configure(api_key=self.gemini_api_key)
        self.model = genai.GenerativeModel('gemini-2.5-flash')
    
    @action(detail=False, methods=['post'])
    def parse_resume(self, request):
        """Parse resume using Gemini AI and extract information"""
        print("\n" + "=" * 80)
        print("🔵 PARSE RESUME ENDPOINT CALLED")
        print("=" * 80)
        
        serializer = ResumeParserSerializer(data=request.data)
        
        if not serializer.is_valid():
            print(f"❌ Serializer errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        resume_file = serializer.validated_data['resume']
        print(f"✅ Resume file received: {resume_file.name}")
        
        try:
            # Extract text from resume
            print("\n📄 Extracting text from file...")
            text = self.extract_text_from_file(resume_file)
            print(f"✅ Text extracted: {len(text)} characters")
            
            if len(text.strip()) < 50:
                return Response(
                    {'error': 'Could not extract enough text from resume. Please check the file format.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Parse using Gemini AI
            print("\n🤖 Parsing with Gemini AI...")
            parsed_data = self.parse_resume_with_gemini(text)
            print(f"✅ Gemini parsing successful")
            
            # Convert to dict for frontend
            print("\n📋 Formatting data for frontend...")
            response_data = self.format_for_frontend(parsed_data)
            print(f"✅ Response data: {response_data}")
            
            print("\n" + "=" * 80)
            print("🎉 PARSE RESUME COMPLETED")
            print("=" * 80 + "\n")
            
            return Response(response_data, status=status.HTTP_200_OK)
            
        except Exception as e:
            print("\n❌ ERROR:", str(e))
            traceback.print_exc()
            return Response(
                {'error': f'Failed to parse resume: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def extract_text_from_file(self, file):
        """Extract text from PDF or DOCX"""
        text = ""
        file_extension = file.name.split('.')[-1].lower()
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=f'.{file_extension}') as tmp_file:
            for chunk in file.chunks():
                tmp_file.write(chunk)
            tmp_path = tmp_file.name
        
        try:
            if file_extension == 'pdf':
                with open(tmp_path, 'rb') as f:
                    pdf_reader = PyPDF2.PdfReader(f)
                    for page in pdf_reader.pages:
                        text += page.extract_text()
            
            elif file_extension in ['docx', 'doc']:
                doc = Document(tmp_path)
                text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
            
            elif file_extension == 'txt':
                with open(tmp_path, 'r', encoding='utf-8') as f:
                    text = f.read()
                    
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
        
        return text
    
    def parse_resume_with_gemini(self, resume_text: str) -> ResumeData:
        """Parse resume using Gemini AI"""
        prompt = f"""
You are an expert resume parser. Extract ALL information from the resume and return ONLY a valid JSON object.

Resume Content:
{resume_text}

Extract and return ONLY a JSON object with this exact structure (no markdown, no code blocks, just pure JSON):
{{
    "full_name": "candidate's full name or null",
    "email": "email address found in resume or null",
    "phone": "phone number found in resume or null",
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
            "duration": "duration (e.g., 2019-2022 or Jan 2019 - Dec 2022 or 3 years)",
            "description": "brief description of role and responsibilities"
        }}
    ],
    "skills": ["skill1", "skill2", "skill3"]
}}

IMPORTANT INSTRUCTIONS:
1. Extract the email address EXACTLY as it appears in the resume
2. Extract the phone number with country code if available
3. List ALL work experiences in chronological order (most recent first)
4. Include company names for ALL positions
5. Extract duration in the format shown in the resume (YYYY-YYYY or Month YYYY - Month YYYY)
6. Return ONLY the JSON object, nothing else
"""
        
        # Generate response with retry logic
        max_retries = 2
        retry_delay = 2  # seconds
        
        for attempt in range(max_retries):
            try:
                response = self.model.generate_content(
                    prompt,
                    generation_config=genai.GenerationConfig(
                        temperature=0,
                        max_output_tokens=8192,
                    )
                )
                break  # Success, exit retry loop
                
            except Exception as e:
                error_message = str(e)
                
                # Check if it's a rate limit error
                if "429" in error_message or "quota" in error_message.lower() or "rate limit" in error_message.lower():
                    print(f"⚠️  Rate limit hit. Attempt {attempt + 1}/{max_retries}")
                    
                    if attempt < max_retries - 1:
                        print(f"   Retrying in {retry_delay} seconds...")
                        import time
                        time.sleep(retry_delay)
                        retry_delay *= 2  # Exponential backoff
                        continue
                    else:
                        raise Exception(
                            "API rate limit exceeded. Please try again in a few minutes. "
                            "The free tier allows 20 requests per day. "
                            "Consider upgrading your Gemini API plan for higher limits."
                        )
                else:
                    raise Exception(f"Gemini API error: {str(e)}")
        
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
        parsed_json = json.loads(result_text)
        parsed_data = ResumeData(**parsed_json)
        
        # Calculate total experience
        if parsed_data.experience:
            total_years = self.calculate_total_experience(parsed_data.experience)
            parsed_data.total_years_of_experience = total_years
        
        return parsed_data
    
    def calculate_years_from_duration(self, duration: str) -> float:
        """Calculate years from duration string"""
        if not duration:
            return 0.0
        
        duration = duration.lower()
        total_years = 0.0
        
        # Pattern 1: "X years Y months"
        years_match = re.search(r'(\d+\.?\d*)\s*years?', duration)
        months_match = re.search(r'(\d+)\s*months?', duration)
        
        if years_match:
            total_years += float(years_match.group(1))
        
        if months_match:
            total_years += float(months_match.group(1)) / 12.0
        
        # Pattern 2: Date ranges like "2020-2023" or "2020 - 2023"
        if total_years == 0.0:
            date_pattern = r'(\d{4})\s*[-––—]\s*(\d{4})'
            date_match = re.search(date_pattern, duration)
            if date_match:
                start_year = int(date_match.group(1))
                end_year = int(date_match.group(2))
                total_years = end_year - start_year
        
        # Pattern 3: Month Year - Month Year (e.g., "Jan 2020 - Dec 2023")
        if total_years == 0.0:
            month_pattern = r'(\w{3,})\s*(\d{4})\s*[-––—]\s*(\w{3,})\s*(\d{4})'
            month_match = re.search(month_pattern, duration, re.IGNORECASE)
            if month_match:
                start_year = int(month_match.group(2))
                end_year = int(month_match.group(4))
                total_years = end_year - start_year
        
        return round(total_years, 1)
    
    def calculate_total_experience(self, experiences: List[Experience]) -> float:
        """Calculate total years of experience"""
        total = 0.0
        for exp in experiences:
            if exp.duration:
                years = self.calculate_years_from_duration(exp.duration)
                total += years
        return round(total, 1)
    
    def format_for_frontend(self, parsed_data: ResumeData) -> dict:
        """Format parsed data for frontend consumption"""
        # Get latest experience for current position and company
        current_position = ""
        company = ""
        if parsed_data.experience:
            latest_exp = parsed_data.experience[0]
            current_position = latest_exp.job_title
            company = latest_exp.company
        
        # Format education as string
        education = ""
        if parsed_data.education:
            edu = parsed_data.education[0]
            education = f"{edu.degree} from {edu.institution}"
            if edu.field:
                education += f" in {edu.field}"
        
        # Format skills as comma-separated string
        skills = ", ".join(parsed_data.skills) if parsed_data.skills else ""
        
        # Format all experiences for display
        experience_list = []
        for exp in parsed_data.experience:
            experience_list.append({
                'job_title': exp.job_title,
                'company': exp.company,
                'duration': exp.duration or '',
                'description': exp.description or ''
            })
        
        return {
            'full_name': parsed_data.full_name or "",
            'email': parsed_data.email or "",
            'phone': parsed_data.phone or "",
            'current_position': current_position,
            'company': company,
            'years_of_experience': int(parsed_data.total_years_of_experience or 0),
            'skills': skills,
            'education': education,
            'experience_list': experience_list,  # Send full experience list
        }