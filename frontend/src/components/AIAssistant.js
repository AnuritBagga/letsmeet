import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { motion } from 'framer-motion';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const AIAssistant = () => {
    const [socket, setSocket] = useState(null);
    const [messages, setMessages] = useState([
        { text: "Hi! I'm your AI assistant powered by Gemini. Ask me anything!", from: 'ai', timestamp: Date.now() }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);

    useEffect(() => {
        const newSocket = io(BACKEND_URL);
        setSocket(newSocket);

        newSocket.on('ai-response', ({ response }) => {
            setMessages(prev => [...prev, { text: response, from: 'ai', timestamp: Date.now() }]);
            setIsTyping(false);
        });

        newSocket.on('ai-error', ({ message }) => {
            setMessages(prev => [...prev, { text: message, from: 'ai', timestamp: Date.now(), error: true }]);
            setIsTyping(false);
        });

        return () => {
            newSocket.disconnect();
        };
    }, []);

    const sendMessage = () => {
        if (input.trim() && socket) {
            setMessages(prev => [...prev, { text: input, from: 'user', timestamp: Date.now() }]);
            socket.emit('ai-message', { message: input });
            setInput('');
            setIsTyping(true);
        }
    };

    const quickPrompts = [
        '💡 Give me conversation starters',
        '🎮 Suggest fun games to play',
        '❓ Ask me interesting questions',
        '🌟 Tell me a fun fact'
    ];

    const handleQuickPrompt = (prompt) => {
        const cleanPrompt = prompt.replace(/^[^\s]+\s/, '');
        setInput(cleanPrompt);
    };

    return (
        <div className="chat-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    style={{ fontSize: '24px' }}
                >
                    🤖
                </motion.div>
                <h3 style={{ fontSize: '20px' }}>AI Assistant</h3>
            </div>

            <div className="chat-messages" style={{ marginBottom: '15px' }}>
                {messages.map((msg, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`message ${msg.from === 'user' ? 'own' : ''}`}
                        style={{
                            background: msg.from === 'ai' ? 'rgba(0, 153, 255, 0.2)' : 'rgba(0, 204, 255, 0.3)',
                            borderLeft: msg.from === 'ai' ? '3px solid #0099ff' : 'none'
                        }}
                    >
                        {msg.from === 'ai' && <strong>AI:</strong>} {msg.text}
                    </motion.div>
                ))}

                {isTyping && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="message"
                        style={{ background: 'rgba(0, 153, 255, 0.2)' }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span>AI is thinking</span>
                            <div className="loading"></div>
                        </div>
                    </motion.div>
                )}
            </div>

            <div style={{ marginBottom: '15px' }}>
                <p style={{ fontSize: '12px', opacity: 0.7, marginBottom: '10px' }}>Quick prompts:</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {quickPrompts.map((prompt, idx) => (
                        <motion.button
                            key={idx}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleQuickPrompt(prompt)}
                            style={{
                                background: 'rgba(0, 153, 255, 0.2)',
                                border: '1px solid rgba(0, 153, 255, 0.3)',
                                borderRadius: '10px',
                                padding: '8px',
                                fontSize: '12px',
                                color: '#fff',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            {prompt}
                        </motion.button>
                    ))}
                </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
                <input
                    type="text"
                    className="glow-input"
                    placeholder="Ask AI anything..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={isTyping}
                    style={{ padding: '10px 15px' }}
                />
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="glow-btn"
                    onClick={sendMessage}
                    disabled={isTyping}
                    style={{ padding: '10px 20px' }}
                >
                    {isTyping ? '⏳' : '🚀'}
                </motion.button>
            </div>
        </div>
    );
};

export default AIAssistant;