from rest_framework import serializers
from .models import Job, JobApplication

class JobSerializer(serializers.ModelSerializer):
    applications_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Job
        fields = ['id', 'title', 'department', 'location', 'description', 
                  'requirements', 'posted_date', 'is_active', 'applications_count']
    
    def get_applications_count(self, obj):
        return obj.applications.count()


class JobApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source='job.title', read_only=True)
    
    class Meta:
        model = JobApplication
        fields = ['id', 'job', 'job_title', 'full_name', 'email', 'phone',
                  'current_position', 'company', 'years_of_experience', 
                  'skills', 'education', 'resume', 'cover_letter',
                  'linkedin_url', 'portfolio_url', 'status', 'applied_date']
        read_only_fields = ['id', 'applied_date', 'status']


class ResumeParserSerializer(serializers.Serializer):
    resume = serializers.FileField()