import requests
import json
import time
from django.conf import settings

class FreeChatAI:
    def __init__(self):
        self.conversation_context = {}
        self.api_url = "https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium"
        self.headers = {"Authorization": "Bearer hf_xxxxxxxxxxxxxxxxxxxxxxxx"}  # Optional, works without too
        
    def get_response(self, message, session_key):
        try:
            print(f"Getting response using Hugging Face API for: {message}")
            
            # Initialize conversation history
            if session_key not in self.conversation_context:
                self.conversation_context[session_key] = []
            
            conversation_history = self.conversation_context[session_key]
            
            # Try Hugging Face API first
            try:
                payload = {
                    "inputs": {
                        "text": message,
                        "past_user_inputs": [msg['user'] for msg in conversation_history[-5:]],
                        "generated_responses": [msg['assistant'] for msg in conversation_history[-5:]]
                    }
                }
                
                response = requests.post(self.api_url, headers=self.headers, json=payload, timeout=10)
                
                if response.status_code == 200:
                    result = response.json()
                    if 'generated_text' in result:
                        ai_response = result['generated_text']
                        
                        # Update conversation history
                        conversation_history.append({
                            'user': message,
                            'assistant': ai_response,
                            'timestamp': time.time()
                        })
                        
                        # Limit history
                        if len(conversation_history) > 20:
                            conversation_history = conversation_history[-20:]
                            self.conversation_context[session_key] = conversation_history
                        
                        return ai_response
                
            except Exception as e:
                print(f"Hugging Face API failed: {e}")
            
            # Fallback to rule-based responses
            return self.get_fallback_response(message)
            
        except Exception as e:
            print(f"Error in get_response: {e}")
            return self.get_fallback_response(message)
    
    def get_fallback_response(self, message):
        """Rule-based fallback responses"""
        message_lower = message.lower()
        
        # Greetings
        if any(word in message_lower for word in ['hello', 'hi', 'hey', 'greetings']):
            return "Hello! I'm your AI assistant. How can I help you today?"
        
        # How are you
        elif 'how are you' in message_lower:
            return "I'm doing great! Thanks for asking. I'm here and ready to help you with anything you need."
        
        # Name
        elif any(word in message_lower for word in ['name', 'who are you']):
            return "I'm ChatBot, your friendly AI assistant! I'm here to help answer questions and chat with you."
        
        # Help
        elif 'help' in message_lower:
            return "I can help you with various tasks like answering questions, providing information, brainstorming ideas, or just having a friendly conversation!"
        
        # Weather
        elif 'weather' in message_lower:
            return "I don't have real-time weather data, but I hope the weather is nice where you are! ☀️"
        
        # Time
        elif 'time' in message_lower:
            from datetime import datetime
            return f"The current time is {datetime.now().strftime('%H:%M:%S')}"
        
        # Joke
        elif 'joke' in message_lower:
            jokes = [
                "Why don't scientists trust atoms? Because they make up everything!",
                "Why did the scarecrow win an award? He was outstanding in his field!",
                "Why don't eggs tell jokes? They'd crack each other up!",
                "What do you call a fake noodle? An impasta!"
            ]
            import random
            return random.choice(jokes)
        
        # Default responses
        else:
            responses = [
                f"That's interesting! You said: '{message}'. Can you tell me more about that?",
                "I understand you're saying: '{}'. What would you like to know about this topic?",
                "Thanks for sharing that! I'd be happy to discuss '{}' with you.",
                "I see you mentioned '{}'. That sounds fascinating! What specific aspect would you like to explore?",
                "Great point about '{}'! How can I assist you further with this?"
            ]
            import random
            response = random.choice(responses)
            return response.format(message)
    
    def clear_session_history(self, session_key):
        if session_key in self.conversation_context:
            self.conversation_context[session_key] = []
            return True
        return False

# Global instance
chat_ai = FreeChatAI()