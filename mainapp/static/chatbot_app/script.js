class ChatBot {
    constructor() {
        this.initializeElements();
        this.isLoading = false;
        this.initEventListeners();
        this.scrollToBottom();
        this.updateSendButton();
    }

    initializeElements() {
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        this.clearButton = document.getElementById('clearChat');
        this.exportButton = document.getElementById('exportChat');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        
        // Check if elements exist
        if (!this.chatMessages || !this.messageInput || !this.sendButton) {
            console.error('Required DOM elements not found');
            return;
        }
    }

    initEventListeners() {
        // Send message events
        this.sendButton.addEventListener('click', () => this.sendMessage());
        
        this.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        this.messageInput.addEventListener('input', () => {
            this.updateSendButton();
            this.resizeTextarea();
        });

        // Clear chat event
        if (this.clearButton) {
            this.clearButton.addEventListener('click', () => this.clearChat());
        }

        // Export chat event
        if (this.exportButton) {
            this.exportButton.addEventListener('click', () => this.exportChat());
        }

        // Auto-resize textarea
        this.messageInput.addEventListener('input', () => this.resizeTextarea());
    }

    resizeTextarea() {
        this.messageInput.style.height = 'auto';
        const newHeight = Math.min(this.messageInput.scrollHeight, 120);
        this.messageInput.style.height = newHeight + 'px';
    }

    updateSendButton() {
        const hasText = this.messageInput.value.trim().length > 0;
        this.sendButton.disabled = !hasText || this.isLoading;
        
        if (this.isLoading) {
            this.sendButton.innerHTML = '<span class="send-text">Sending...</span><span class="send-icon">⏳</span>';
        } else {
            this.sendButton.innerHTML = '<span class="send-text">Send</span><span class="send-icon">🚀</span>';
        }
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || this.isLoading) return;

        console.log('Sending message:', message);

        // Add user message to chat
        this.addMessage(message, true);
        this.messageInput.value = '';
        this.resizeTextarea();
        this.updateSendButton();

        // Show loading indicator
        this.showLoading();

        try {
            const response = await fetch('/api/send-message/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCSRFToken()
                },
                body: JSON.stringify({
                    message: message,
                    session_id: window.sessionId,
                    session_key: window.sessionKey
                })
            });

            const data = await response.json();
            console.log('Response:', data);

            this.hideLoading();

            if (response.ok && data.success) {
                this.addMessage(data.ai_response, false);
                this.updateMessageCount();
                this.showNotification('Message sent successfully', 'success');
            } else {
                this.showNotification('Error: ' + (data.error || 'Failed to send message'), 'error');
                // Add error message to chat
                this.addMessage('Sorry, I encountered an error. Please try again.', false);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideLoading();
            this.showNotification('Network error. Please check your connection.', 'error');
            this.addMessage('Network error. Please check your connection and try again.', false);
        }
    }

    addMessage(text, isUser) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        messageDiv.innerHTML = `
            <div class="message-avatar">
                ${isUser ? '👤' : '🤖'}
            </div>
            <div class="message-content">
                <div class="message-text">${this.escapeHtml(text)}</div>
                <div class="message-footer">
                    <span class="message-time">${timeString}</span>
                    ${!isUser ? '<span class="message-ai-label">AI Assistant</span>' : ''}
                </div>
            </div>
        `;

        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();

        return messageDiv;
    }

    async clearChat() {
        if (!confirm('Are you sure you want to clear the chat history? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`/api/clear-chat/${window.sessionId}/`, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': this.getCSRFToken(),
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (response.ok && data.success) {
                this.chatMessages.innerHTML = '';
                this.addMessage('Chat history cleared. How can I help you today?', false);
                this.updateMessageCount();
                this.showNotification('Chat cleared successfully', 'success');
            } else {
                this.showNotification('Error clearing chat: ' + (data.error || 'Unknown error'), 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showNotification('Error clearing chat history', 'error');
        }
    }

    async exportChat() {
        try {
            const messages = Array.from(this.chatMessages.querySelectorAll('.message'));
            let exportText = `AI ChatBot Conversation\n`;
            exportText += `Exported: ${new Date().toLocaleString()}\n`;
            exportText += `Session: ${window.sessionId}\n`;
            exportText += '='.repeat(50) + '\n\n';

            messages.forEach(message => {
                const isUser = message.classList.contains('user-message');
                const time = message.querySelector('.message-time').textContent;
                const text = message.querySelector('.message-text').textContent;

                exportText += `[${time}] ${isUser ? 'You' : 'AI'}: ${text}\n\n`;
            });

            // Create and download file
            const blob = new Blob([exportText], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `chatbot-conversation-${new Date().toISOString().split('T')[0]}.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showNotification('Conversation exported successfully', 'success');
        } catch (error) {
            console.error('Error exporting chat:', error);
            this.showNotification('Error exporting conversation', 'error');
        }
    }

    showLoading() {
        this.isLoading = true;
        this.updateSendButton();
        if (this.loadingIndicator) {
            this.loadingIndicator.style.display = 'flex';
        }
    }

    hideLoading() {
        this.isLoading = false;
        this.updateSendButton();
        if (this.loadingIndicator) {
            this.loadingIndicator.style.display = 'none';
        }
    }

    scrollToBottom() {
        if (this.chatMessages) {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }
    }

    updateMessageCount() {
        const messageCount = document.querySelector('.message-count');
        if (messageCount) {
            const messages = this.chatMessages.querySelectorAll('.message');
            const count = messages.length;
            messageCount.textContent = `${count} message${count !== 1 ? 's' : ''}`;
        }
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            max-width: 400px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        `;

        document.body.appendChild(notification);

        // Remove after 4 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getCSRFToken() {
        // Try to get CSRF token from meta tag
        const metaToken = document.querySelector('meta[name="csrf-token"]');
        if (metaToken) {
            return metaToken.getAttribute('content');
        }

        // Try to get from cookies
        const name = 'csrftoken';
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue || window.csrfToken;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing ChatBot...');
    try {
        window.chatBot = new ChatBot();
        console.log('ChatBot initialized successfully');
    } catch (error) {
        console.error('Error initializing ChatBot:', error);
    }
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    @keyframes messageSlideIn {
        from {
            opacity: 0;
            transform: translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .message {
        animation: messageSlideIn 0.3s ease;
    }
    
    .loading-dots {
        display: flex;
        gap: 4px;
    }
    
    .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #3b82f6;
        animation: dotPulse 1.4s ease-in-out infinite both;
    }
    
    .dot:nth-child(1) { animation-delay: -0.32s; }
    .dot:nth-child(2) { animation-delay: -0.16s; }
    
    @keyframes dotPulse {
        0%, 80%, 100% {
            transform: scale(0.8);
            opacity: 0.5;
        }
        40% {
            transform: scale(1);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);