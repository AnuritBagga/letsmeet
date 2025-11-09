import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import { motion } from 'framer-motion';
import AIAssistant from './AIAssistant';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const RoomChat = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const roomData = location.state;

    const [socket, setSocket] = useState(null);
    const [peers, setPeers] = useState([]);
    const [myStream, setMyStream] = useState(null);
    const [users, setUsers] = useState([]);
    const [isVideoOn, setIsVideoOn] = useState(true);
    const [isAudioOn, setIsAudioOn] = useState(true);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [showAI, setShowAI] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    const myVideoRef = useRef();
    const peersRef = useRef([]);

    useEffect(() => {
        if (!roomData) {
            navigate('/');
            return;
        }

        const newSocket = io(BACKEND_URL);
        setSocket(newSocket);

        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(stream => {
                setMyStream(stream);
                if (myVideoRef.current) {
                    myVideoRef.current.srcObject = stream;
                }

                newSocket.emit('join-room', {
                    roomId: roomData.roomId,
                    password: roomData.password,
                    userName: roomData.name
                });
            })
            .catch(err => {
                console.error('Error accessing media devices:', err);
                alert('Please allow camera and microphone access');
            });

        newSocket.on('room-joined', ({ users: roomUsers }) => {
            setUsers(roomUsers);
        });

        newSocket.on('user-joined', ({ userId, userName }) => {
            setUsers(prev => [...prev, { id: userId, userName }]);
            createPeer(newSocket, userId, myStream);
        });

        newSocket.on('user-left', ({ userId }) => {
            setUsers(prev => prev.filter(u => u.id !== userId));
            const peer = peersRef.current.find(p => p.peerId === userId);
            if (peer) {
                peer.peer.destroy();
                peersRef.current = peersRef.current.filter(p => p.peerId !== userId);
                setPeers([...peersRef.current]);
            }
        });

        newSocket.on('offer', ({ offer, from }) => {
            handleOffer(newSocket, offer, from, myStream);
        });

        newSocket.on('answer', ({ answer, from }) => {
            const peer = peersRef.current.find(p => p.peerId === from);
            if (peer) {
                peer.peer.signal(answer);
            }
        });

        newSocket.on('ice-candidate', ({ candidate, from }) => {
            const peer = peersRef.current.find(p => p.peerId === from);
            if (peer) {
                peer.peer.signal(candidate);
            }
        });

        newSocket.on('receive-message', ({ message, from, timestamp }) => {
            setMessages(prev => [...prev, { text: message, from, timestamp }]);
        });

        newSocket.on('room-error', ({ message }) => {
            alert(message);
            navigate('/');
        });

        return () => {
            if (myStream) {
                myStream.getTracks().forEach(track => track.stop());
            }
            peersRef.current.forEach(({ peer }) => peer.destroy());
            newSocket.disconnect();
        };
    }, []);

    const createPeer = (socket, userId, stream) => {
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        peer.on('signal', signal => {
            socket.emit('offer', { offer: signal, to: userId, roomId: roomData.roomId });
        });

        peer.on('stream', remoteStream => {
            const peerObj = { peerId: userId, peer, stream: remoteStream };
            peersRef.current.push(peerObj);
            setPeers([...peersRef.current]);
        });

        peer.on('error', err => console.error('Peer error:', err));

        return peer;
    };

    const handleOffer = (socket, offer, from, stream) => {
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        peer.on('signal', signal => {
            socket.emit('answer', { answer: signal, to: from });
        });

        peer.on('stream', remoteStream => {
            const peerObj = { peerId: from, peer, stream: remoteStream };
            peersRef.current.push(peerObj);
            setPeers([...peersRef.current]);
        });

        peer.signal(offer);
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

    const shareScreen = async () => {
        if (!isScreenSharing) {
            try {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                const screenTrack = screenStream.getVideoTracks()[0];

                const videoTrack = myStream.getVideoTracks()[0];
                myStream.removeTrack(videoTrack);
                myStream.addTrack(screenTrack);

                if (myVideoRef.current) {
                    myVideoRef.current.srcObject = myStream;
                }

                peersRef.current.forEach(({ peer }) => {
                    peer.replaceTrack(videoTrack, screenTrack, myStream);
                });

                setIsScreenSharing(true);

                screenTrack.onended = () => {
                    stopScreenShare(videoTrack);
                };
            } catch (err) {
                console.error('Error sharing screen:', err);
            }
        } else {
            stopScreenShare();
        }
    };

    const stopScreenShare = (originalTrack) => {
        const screenTrack = myStream.getVideoTracks()[0];
        screenTrack.stop();

        navigator.mediaDevices.getUserMedia({ video: true }).then(stream => {
            const newVideoTrack = stream.getVideoTracks()[0];
            myStream.removeTrack(screenTrack);
            myStream.addTrack(newVideoTrack);

            if (myVideoRef.current) {
                myVideoRef.current.srcObject = myStream;
            }

            peersRef.current.forEach(({ peer }) => {
                peer.replaceTrack(screenTrack, newVideoTrack, myStream);
            });

            setIsScreenSharing(false);
        });
    };

    const sendMessage = () => {
        if (newMessage.trim() && socket) {
            socket.emit('send-message', { message: newMessage, roomId: roomData.roomId });
            setNewMessage('');
        }
    };

    return (
        <div style={{ minHeight: '100vh', padding: '20px' }}>
            <div className="animated-bg">
                <div className="glow-orb orb-1"></div>
                <div className="glow-orb orb-2"></div>
                <div className="glow-orb orb-3"></div>
            </div>

            <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="glow-btn" onClick={() => navigate('/')} style={{ padding: '10px 20px', fontSize: '16px' }}>
                        ← Leave Room
                    </motion.button>
                    <div style={{ textAlign: 'center' }}>
                        <h1 style={{ fontSize: '36px', background: 'linear-gradient(135deg, #0099ff, #00ffff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '5px' }}>
                            Room: {roomData?.roomId}
                        </h1>
                        <p style={{ fontSize: '14px', opacity: 0.7 }}>
                            {users.length} {users.length === 1 ? 'participant' : 'participants'}
                        </p>
                    </div>
                    <div style={{ width: '120px' }}></div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: peers.length === 0 ? '1fr' : peers.length === 1 ? '1fr 1fr' : 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                    <div className="video-container" style={{ position: 'relative', aspectRatio: '4/3' }}>
                        <video ref={myVideoRef} autoPlay muted playsInline style={{ transform: 'scaleX(-1)' }} />
                        <div style={{ position: 'absolute', bottom: '15px', left: '15px', background: 'rgba(0, 0, 0, 0.7)', padding: '8px 15px', borderRadius: '20px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {roomData?.name} (You)
                            {isScreenSharing && <span style={{ background: '#0099ff', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>Sharing</span>}
                        </div>
                        {!isVideoOn && (
                            <div style={{ position: 'absolute', inset: 0, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '64px' }}>
                                👤
                            </div>
                        )}
                    </div>

                    {peers.map(({ peerId, stream }) => {
                        const user = users.find(u => u.id === peerId);
                        return (
                            <div key={peerId} className="video-container" style={{ position: 'relative', aspectRatio: '4/3' }}>
                                <video
                                    ref={ref => {
                                        if (ref) ref.srcObject = stream;
                                    }}
                                    autoPlay
                                    playsInline
                                />
                                <div style={{ position: 'absolute', bottom: '15px', left: '15px', background: 'rgba(0, 0, 0, 0.7)', padding: '8px 15px', borderRadius: '20px', fontSize: '14px' }}>
                                    {user?.userName || 'User'}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginBottom: '30px', flexWrap: 'wrap' }}>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className={`control-btn ${isAudioOn ? '' : 'active'}`} onClick={toggleAudio} title={isAudioOn ? 'Mute' : 'Unmute'}>
                        {isAudioOn ? '🎤' : '🔇'}
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className={`control-btn ${isVideoOn ? '' : 'active'}`} onClick={toggleVideo} title={isVideoOn ? 'Turn off video' : 'Turn on video'}>
                        {isVideoOn ? '📹' : '📷'}
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className={`control-btn ${isScreenSharing ? 'active' : ''}`} onClick={shareScreen} title={isScreenSharing ? 'Stop sharing' : 'Share screen'}>
                        🖥️
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn" onClick={() => setShowAI(!showAI)} title="AI Assistant">
                        🤖
                    </motion.button>

                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="control-btn danger" onClick={() => navigate('/')} title="Leave Room">
                        📞
                    </motion.button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: showAI ? '1fr 1fr' : '1fr', gap: '20px' }}>
                    <div className="chat-container">
                        <h3 style={{ marginBottom: '15px', fontSize: '20px' }}>💬 Chat</h3>
                        <div className="chat-messages">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`message ${msg.from === roomData?.name ? 'own' : ''}`}>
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
                                style={{ padding: '10px 15px' }}
                            />
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="glow-btn" onClick={sendMessage} style={{ padding: '10px 20px' }}>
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

export default RoomChat;