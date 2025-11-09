import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import { motion, AnimatePresence } from 'framer-motion';
import AIAssistant from './AIAssistant';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const RandomChat = () => {
    const navigate = useNavigate();
    const [socket, setSocket] = useState(null);
    const [peer, setPeer] = useState(null);
    const [myStream, setMyStream] = useState(null);
    const [partnerStream, setPartnerStream] = useState(null);
    const [partnerId, setPartnerId] = useState(null);
    const [status, setStatus] = useState('initializing');
    const [isVideoOn, setIsVideoOn] = useState(true);
    const [isAudioOn, setIsAudioOn] = useState(true);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [reactions, setReactions] = useState([]);
    const [showAI, setShowAI] = useState(false);
    const [roomId, setRoomId] = useState('');

    const myVideoRef = useRef();
    const partnerVideoRef = useRef();

    useEffect(() => {
        const newSocket = io(BACKEND_URL);
        setSocket(newSocket);

        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(stream => {
                setMyStream(stream);
                if (myVideoRef.current) {
                    myVideoRef.current.srcObject = stream;
                }
                setStatus('waiting');
                newSocket.emit('join-random', { timestamp: Date.now() });
            })
            .catch(err => {
                console.error('Error accessing media devices:', err);
                setStatus('error');
            });

        newSocket.on('waiting', () => {
            setStatus('waiting');
        });

        newSocket.on('matched', ({ partnerId: newPartnerId, roomId: newRoomId }) => {
            setPartnerId(newPartnerId);
            setRoomId(newRoomId);
            setStatus('connecting');
            initiateCall(newSocket, newPartnerId);
        });

        newSocket.on('offer', ({ offer, from }) => {
            handleOffer(newSocket, offer, from);
        });

        newSocket.on('answer', ({ answer }) => {
            if (peer) {
                peer.signal(answer);
            }
        });

        newSocket.on('ice-candidate', ({ candidate }) => {
            if (peer) {
                peer.signal(candidate);
            }
        });

        newSocket.on('partner-disconnected', () => {
            setStatus('disconnected');
            cleanupCall();
        });

        newSocket.on('partner-skipped', () => {
            setStatus('skipped');
            cleanupCall();
        });

        newSocket.on('receive-message', ({ message, from }) => {
            setMessages(prev => [...prev, { text: message, from, type: 'received' }]);
        });

        newSocket.on('receive-reaction', ({ emoji, from }) => {
            const reactionId = Date.now();
            setReactions(prev => [...prev, { id: reactionId, emoji, x: Math.random() * 80 + 10 }]);
            setTimeout(() => {
                setReactions(prev => prev.filter(r => r.id !== reactionId));
            }, 2000);
        });

        return () => {
            if (myStream) {
                myStream.getTracks().forEach(track => track.stop());
            }
            if (peer) {
                peer.destroy();
            }
            newSocket.disconnect();
        };
    }, []);

    const initiateCall = (socket, partnerId) => {
        const newPeer = new Peer({
            initiator: true,
            trickle: false,
            stream: myStream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        newPeer.on('signal', data => {
            socket.emit('offer', { offer: data, to: partnerId, roomId });
        });

        newPeer.on('stream', stream => {
            setPartnerStream(stream);
            if (partnerVideoRef.current) {
                partnerVideoRef.current.srcObject = stream;
            }
            setStatus('connected');
        });

        newPeer.on('error', err => {
            console.error('Peer error:', err);
        });

        setPeer(newPeer);
    };

    const handleOffer = (socket, offer, from) => {
        const newPeer = new Peer({
            initiator: false,
            trickle: false,
            stream: myStream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        newPeer.on('signal', data => {
            socket.emit('answer', { answer: data, to: from });
        });

        newPeer.on('stream', stream => {
            setPartnerStream(stream);
            if (partnerVideoRef.current) {
                partnerVideoRef.current.srcObject = stream;
            }
            setStatus('connected');
        });

        newPeer.signal(offer);
        setPeer(newPeer);
    };

    const cleanupCall = () => {
        if (partnerStream) {
            partnerStream.getTracks().forEach(track => track.stop());
            setPartnerStream(null);
        }
        if (peer) {
            peer.destroy();
            setPeer(null);
        }
        setPartnerId(null);
        setMessages([]);
    };

    const skipPartner = () => {
        if (socket) {
            socket.emit('skip-partner');
            cleanupCall();
            setStatus('waiting');
            socket.emit('join-random', { timestamp: Date.now() });
        }
    };

    const toggleVideo = () => {
        if (myStream) {
            const videoTrack = myStream.getVideoTracks()[0];
            videoTrack.enabled = !videoTrack.enabled;
            setIsVideoOn(videoTrack.enabled);
        }
    };

    const toggleAudio = () => {
        if (myStream) {
            const audioTrack = myStream.getAudioTracks()[0];
            audioTrack.enabled = !audioTrack.enabled;
            setIsAudioOn(audioTrack.enabled);
        }
    };

    const sendMessage = () => {
        if (newMessage.trim() && socket && roomId) {
            socket.emit('send-message', { message: newMessage, roomId });
            setMessages(prev => [...prev, { text: newMessage, from: 'You', type: 'sent' }]);
            setNewMessage('');
        }
    };

    const sendReaction = (emoji) => {
        if (socket && roomId) {
            socket.emit('send-reaction', { emoji, roomId });
            const reactionId = Date.now();
            setReactions(prev => [...prev, { id: reactionId, emoji, x: Math.random() * 80 + 10 }]);
            setTimeout(() => {
                setReactions(prev => prev.filter(r => r.id !== reactionId));
            }, 2000);
        }
    };

    const StatusDisplay = () => {
        const statusMessages = {
            initializing: { text: 'Initializing camera...', icon: '📹' },
            waiting: { text: 'Looking for someone...', icon: '🔍' },
            connecting: { text: 'Connecting...', icon: '🔄' },
            connected: { text: 'Connected!', icon: '✅' },
            disconnected: { text: 'Partner disconnected', icon: '❌' },
            skipped: { text: 'Partner skipped', icon: '⏭️' },
            error: { text: 'Camera access denied', icon: '⚠️' }
        };

        const current = statusMessages[status] || statusMessages.initializing;

        return (
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                    background: 'rgba(0, 153, 255, 0.2)',
                    padding: '15px 30px',
                    borderRadius: '50px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '20px'
                }}
            >
                <span style={{ fontSize: '24px' }}>{current.icon}</span>
                <span style={{ fontSize: '18px', fontWeight: '600' }}>{current.text}</span>
                {(status === 'waiting' || status === 'connecting') && <div className="loading"></div>}
            </motion.div>
        );
    };

    return (
        <div style={{ minHeight: '100vh', padding: '20px' }}>
            <div className="animated-bg">
                <div className="glow-orb orb-1"></div>
                <div className="glow-orb orb-2"></div>
                <div className="glow-orb orb-3"></div>
            </div>

            <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="glow-btn"
                        onClick={() => navigate('/')}
                        style={{ padding: '10px 20px', fontSize: '16px' }}
                    >
                        ← Home
                    </motion.button>
                    <h1 style={{ fontSize: '36px', background: 'linear-gradient(135deg, #0099ff, #00ffff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Random Chat
                    </h1>
                    <div style={{ width: '100px' }}></div>
                </div>

                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                    <StatusDisplay />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                    <div className="video-container" style={{ position: 'relative', aspectRatio: '4/3' }}>
                        <video ref={myVideoRef} autoPlay muted playsInline style={{ transform: 'scaleX(-1)' }} />
                        <div style={{ position: 'absolute', bottom: '15px', left: '15px', background: 'rgba(0, 0, 0, 0.7)', padding: '8px 15px', borderRadius: '20px', fontSize: '14px' }}>
                            You {!isVideoOn && '(Video Off)'}
                        </div>
                    </div>

                    <div className="video-container" style={{ position: 'relative', aspectRatio: '4/3', background: partnerStream ? '#000' : 'rgba(255, 255, 255, 0.05)' }}>
                        {partnerStream ? (
                            <>
                                <video ref={partnerVideoRef} autoPlay playsInline />
                                <div style={{ position: 'absolute', bottom: '15px', left: '15px', background: 'rgba(0, 0, 0, 0.7)', padding: '8px 15px', borderRadius: '20px', fontSize: '14px' }}>
                                    Stranger
                                </div>
                            </>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '48px', opacity: 0.3 }}>
                                {status === 'waiting' ? '🔍' : '👤'}
                            </div>
                        )}

                        <AnimatePresence>
                            {reactions.map(reaction => (
                                <motion.div
                                    key={reaction.id}
                                    className="emoji-reaction"
                                    initial={{ bottom: '20%', left: `${reaction.x}%`, opacity: 1, scale: 0 }}
                                    animate={{ bottom: '80%', opacity: 0, scale: 1.5 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 2 }}
                                    style={{ position: 'absolute' }}
                                >
                                    {reaction.emoji}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginBottom: '30px', flexWrap: 'wrap' }}>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className={`control-btn ${isAudioOn ? '' : 'active'}`} onClick={toggleAudio} title={isAudioOn ? 'Mute' : 'Unmute'}>
                        {isAudioOn ? '🎤' : '🔇'}
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className={`control-btn ${isVideoOn ? '' : 'active'}`} onClick={toggleVideo} title={isVideoOn ? 'Turn off video' : 'Turn on video'}>
                        {isVideoOn ? '📹' : '📷'}
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={() => sendReaction('👍')} title="Like">
                        👍
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={() => sendReaction('❤️')} title="Love">
                        ❤️
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={() => sendReaction('😂')} title="Laugh">
                        😂
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={() => setShowAI(!showAI)} title="AI Assistant">
                        🤖
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={skipPartner} disabled={status !== 'connected' && status !== 'disconnected' && status !== 'skipped'} title="Next">
                        ⏭️
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn danger" onClick={() => navigate('/')} title="End Call">
                        📞
                    </motion.button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: showAI ? '1fr 1fr' : '1fr', gap: '20px' }}>
                    <div className="chat-container">
                        <h3 style={{ marginBottom: '15px', fontSize: '20px' }}>💬 Chat</h3>
                        <div className="chat-messages">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`message ${msg.type === 'sent' ? 'own' : ''}`}>
                                    <strong>{msg.from}:</strong> {msg.text}
                                </div>
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input
                                type="text"
                                className="glow-input"
                                placeholder="Type a message..."
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                disabled={status !== 'connected'}
                                style={{ padding: '10px 15px' }}
                            />
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="glow-btn" onClick={sendMessage} disabled={status !== 'connected'} style={{ padding: '10px 20px' }}>
                                Send
                            </motion.button>
                        </div>
                    </div>

                    {showAI && <AIAssistant />}
                </div>
            </div>
        </div>
    );
};

export default RandomChat;