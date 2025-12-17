from django.contrib import admin
from .models import Job, JobApplication

@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ['title', 'department', 'location', 'posted_date', 'is_active']
    list_filter = ['department', 'is_active', 'posted_date']
    search_fields = ['title', 'department', 'location']

@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'job', 'email', 'status', 'applied_date']
    list_filter = ['status', 'applied_date', 'job']
    search_fields = ['full_name', 'email', 'job__title']
    readonly_fields = ['applied_date']