import openai
import os
from dotenv import load_dotenv

load_dotenv()

def test_openai():
    try:
        client = openai.OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
        
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": "Say 'Hello World'"}],
            max_tokens=10
        )
        
        print("API Key is working!")
        print("Response:", response.choices[0].message.content)
        return True
        
    except Exception as e:
        print(f"API Key error: {e}")
        return False

if __name__ == "__main__":
    test_openai()