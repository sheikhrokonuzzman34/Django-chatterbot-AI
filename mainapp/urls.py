from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('chat/', views.chat_view, name='chat'),
    path('api/send-message/', views.send_message, name='send_message'),
    path('api/clear-chat/<int:session_id>/', views.clear_chat, name='clear_chat'),
    path('sessions/', views.chat_sessions, name='chat_sessions'),
]