from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import JobViewSet, JobApplicationViewSet

router = DefaultRouter()
router.register('jobs', JobViewSet, basename='job')
router.register('forms', JobApplicationViewSet, basename='application')

urlpatterns = [
    path('', include(router.urls)),
]