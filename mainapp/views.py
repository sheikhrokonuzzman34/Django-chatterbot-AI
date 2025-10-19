from django.shortcuts import render, redirect
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib import messages
import json
from .models import ChatSession, ChatMessage
from .chat_ai import chat_ai

def home(request):
    """Home page with chatbot information"""
    return render(request, 'chatbot_app/home.html')

def chat_view(request):
    """Main chat interface"""
    # Get or create chat session
    session_key = request.session.session_key
    if not session_key:
        request.session.create()
        session_key = request.session.session_key
    
    chat_session, created = ChatSession.objects.get_or_create(
        session_key=session_key
    )
    
    # Get chat history (last 50 messages)
    chat_messages = chat_session.messages.all()[:50]
    
    context = {
        'messages': chat_messages,
        'session_id': chat_session.id,
        'session_key': session_key,
        'total_messages': chat_messages.count()
    }
    
    return render(request, 'chatbot_app/chat.html', context)

@csrf_exempt
def send_message(request):
    """API endpoint to handle chat messages"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            user_message = data.get('message', '').strip()
            session_id = data.get('session_id')
            session_key = data.get('session_key')
            
            if not user_message:
                return JsonResponse({'error': 'Message cannot be empty'}, status=400)
            
            if len(user_message) > 2000:
                return JsonResponse({'error': 'Message too long (max 2000 characters)'}, status=400)
            
            # Get chat session
            try:
                chat_session = ChatSession.objects.get(id=session_id, session_key=session_key)
            except ChatSession.DoesNotExist:
                return JsonResponse({'error': 'Invalid session'}, status=400)
            
            # Get AI response
            ai_response = chat_ai.get_response(user_message, session_key)
            
            # Save to database
            chat_message = ChatMessage.objects.create(
                session=chat_session,
                user_message=user_message,
                ai_response=ai_response,
                tokens_used=len(user_message.split()) + len(ai_response.split())  # Rough estimate
            )
            
            # Update session title if it's the first message
            if not chat_session.title and len(user_message) > 0:
                chat_session.title = user_message[:50] + "..." if len(user_message) > 50 else user_message
                chat_session.save()
            
            return JsonResponse({
                'success': True,
                'user_message': user_message,
                'ai_response': ai_response,
                'message_id': chat_message.id,
                'timestamp': chat_message.created_at.strftime('%H:%M:%S')
            })
            
        except json.JSONDecodeError:
            return JsonResponse({'error': 'Invalid JSON data'}, status=400)
        except Exception as e:
            return JsonResponse({'error': f'Server error: {str(e)}'}, status=500)
    
    return JsonResponse({'error': 'Method not allowed'}, status=405)

@csrf_exempt
def clear_chat(request, session_id):
    """Clear chat history for a session"""
    if request.method == 'POST':
        try:
            session_key = request.session.session_key
            chat_session = ChatSession.objects.get(id=session_id, session_key=session_key)
            
            # Clear database messages
            chat_session.messages.all().delete()
            
            # Clear AI conversation context
            chat_ai.clear_session_history(session_key)
            
            return JsonResponse({
                'success': True,
                'message': 'Chat history cleared successfully'
            })
            
        except ChatSession.DoesNotExist:
            return JsonResponse({'error': 'Session not found'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)
    
    return JsonResponse({'error': 'Method not allowed'}, status=405)

def chat_sessions(request):
    """View all chat sessions"""
    session_key = request.session.session_key
    
    if session_key:
        sessions = ChatSession.objects.filter(session_key=session_key).prefetch_related('messages')
    else:
        sessions = ChatSession.objects.none()
    
    return render(request, 'chatbot_app/sessions.html', {
        'sessions': sessions,
        'total_sessions': sessions.count()
    })