import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Home = () => {
    const navigate = useNavigate();
    const [showRoomForm, setShowRoomForm] = useState(false);
    const [roomData, setRoomData] = useState({ name: '', roomId: '', password: '' });
    const [stars, setStars] = useState([]);

    useEffect(() => {
        // Generate random stars
        const newStars = [];
        for (let i = 0; i < 100; i++) {
            newStars.push({
                id: i,
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                delay: Math.random() * 4
            });
        }
        setStars(newStars);

        // Generate floating particles
        const particles = [];
        for (let i = 0; i < 20; i++) {
            particles.push({
                id: i,
                left: `${Math.random() * 100}%`,
                delay: Math.random() * 8
            });
        }
    }, []);

    const handleRandomChat = () => {
        navigate('/random');
    };

    const handleRoomChat = () => {
        if (roomData.name && roomData.roomId && roomData.password) {
            navigate('/room', { state: roomData });
        } else {
            alert('Please fill all fields');
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative' }}>
            <div className="animated-bg">
                <div className="glow-orb orb-1"></div>
                <div className="glow-orb orb-2"></div>
                <div className="glow-orb orb-3"></div>

                {/* Shooting Stars */}
                <div className="shooting-star"></div>
                <div className="shooting-star"></div>
                <div className="shooting-star"></div>
                <div className="shooting-star"></div>
                <div className="shooting-star"></div>
                <div className="shooting-star"></div>

                {/* Stars */}
                <div className="stars">
                    {stars.map(star => (
                        <div
                            key={star.id}
                            className="star"
                            style={{
                                top: star.top,
                                left: star.left,
                                animationDelay: `${star.delay}s`
                            }}
                        />
                    ))}
                </div>

                {/* Floating Particles */}
                {[...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="particle"
                        style={{
                            left: `${Math.random() * 100}%`,
                            bottom: 0,
                            animationDelay: `${Math.random() * 8}s`
                        }}
                    />
                ))}
            </div>

            <div style={{ maxWidth: '1200px', width: '100%', zIndex: 1 }}>
                <motion.div
                    initial={{ opacity: 0, y: -100 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, type: 'spring', bounce: 0.4 }}
                    style={{ textAlign: 'center', marginBottom: '60px' }}
                >
                    <motion.h1
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.8, type: 'spring', bounce: 0.6 }}
                        style={{
                            fontSize: '90px',
                            fontWeight: '900',
                            background: 'linear-gradient(135deg, #00ccff, #0099ff, #00ffff)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            marginBottom: '20px',
                            textShadow: '0 0 80px rgba(0, 153, 255, 0.8)',
                            letterSpacing: '5px',
                            position: 'relative'
                        }}
                    >
                        Let'sMeet
                        <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                            style={{ display: 'inline-block', marginLeft: '15px' }}
                        >
                            🚀
                        </motion.span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5, duration: 1 }}
                        style={{
                            fontSize: '24px',
                            marginBottom: '15px',
                            color: '#00ccff',
                            fontWeight: '300',
                            letterSpacing: '2px'
                        }}
                    >
                        Connect Instantly • Chat Freely • Meet Globally
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.8, duration: 0.6 }}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '15px',
                            background: 'rgba(0, 153, 255, 0.1)',
                            padding: '10px 25px',
                            borderRadius: '50px',
                            border: '1px solid rgba(0, 153, 255, 0.3)'
                        }}
                    >
                        <div className="loading" style={{ width: '12px', height: '12px' }}></div>
                        <span style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.9)' }}>
              10,247 people online now
            </span>
                    </motion.div>
                </motion.div>

                {/* Two Separate Option Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '50px' }}>
                    {/* Random Chat Card */}
                    <motion.div
                        initial={{ opacity: 0, x: -100 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1, duration: 0.8, type: 'spring' }}
                        whileHover={{ scale: 1.05, rotate: 2 }}
                        className="glass-card"
                        style={{ textAlign: 'center', position: 'relative' }}
                    >
                        <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            style={{ fontSize: '80px', marginBottom: '20px' }}
                        >
                            🎲
                        </motion.div>

                        <h2 style={{ fontSize: '32px', marginBottom: '15px', color: '#00ccff' }}>
                            Random Chat
                        </h2>

                        <p style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '25px', lineHeight: '1.6' }}>
                            Experience the thrill of spontaneous connections! Meet random people from around the world instantly. No registration needed.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '25px' }}>
                            {['⚡ Instant Matching', '🌍 Global Users', '👤 Anonymous', '🔄 Skip Anytime'].map((feature, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 1.2 + idx * 0.1 }}
                                    style={{
                                        background: 'rgba(0, 153, 255, 0.1)',
                                        padding: '10px 15px',
                                        borderRadius: '10px',
                                        fontSize: '14px',
                                        border: '1px solid rgba(0, 153, 255, 0.2)'
                                    }}
                                >
                                    {feature}
                                </motion.div>
                            ))}
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className="glow-btn"
                            onClick={handleRandomChat}
                            style={{ width: '100%', fontSize: '18px' }}
                        >
                            Start Random Chat
                        </motion.button>

                        <div style={{
                            position: 'absolute',
                            top: '-10px',
                            right: '-10px',
                            background: 'linear-gradient(135deg, #ff0080, #ff0000)',
                            padding: '5px 15px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '700',
                            boxShadow: '0 0 20px rgba(255, 0, 128, 0.6)'
                        }}>
                            HOT 🔥
                        </div>
                    </motion.div>

                    {/* Room Chat Card */}
                    <motion.div
                        initial={{ opacity: 0, x: 100 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1, duration: 0.8, type: 'spring' }}
                        whileHover={{ scale: 1.05, rotate: -2 }}
                        className="glass-card"
                        style={{ textAlign: 'center', position: 'relative' }}
                    >
                        <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 3, repeat: Infinity }}
                            style={{ fontSize: '80px', marginBottom: '20px' }}
                        >
                            🚪
                        </motion.div>

                        <h2 style={{ fontSize: '32px', marginBottom: '15px', color: '#00ccff' }}>
                            Room Chat
                        </h2>

                        <p style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '25px', lineHeight: '1.6' }}>
                            Create or join private rooms with friends, family, or colleagues. Secure, password-protected meetings with multiple participants.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '25px' }}>
                            {['🔒 Password Protected', '👥 Multi-User', '🖥️ Screen Share', '💬 Group Chat'].map((feature, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 1.2 + idx * 0.1 }}
                                    style={{
                                        background: 'rgba(0, 153, 255, 0.1)',
                                        padding: '10px 15px',
                                        borderRadius: '10px',
                                        fontSize: '14px',
                                        border: '1px solid rgba(0, 153, 255, 0.2)'
                                    }}
                                >
                                    {feature}
                                </motion.div>
                            ))}
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className="glow-btn"
                            onClick={() => setShowRoomForm(!showRoomForm)}
                            style={{ width: '100%', fontSize: '18px', background: 'linear-gradient(135deg, #00ff88, #00cc66)' }}
                        >
                            {showRoomForm ? 'Hide Form' : 'Create/Join Room'}
                        </motion.button>

                        <div style={{
                            position: 'absolute',
                            top: '-10px',
                            right: '-10px',
                            background: 'linear-gradient(135deg, #00ff88, #00cc66)',
                            padding: '5px 15px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '700',
                            color: '#000',
                            boxShadow: '0 0 20px rgba(0, 255, 136, 0.6)'
                        }}>
                            NEW ✨
                        </div>
                    </motion.div>
                </div>

                {/* Room Form */}
                <AnimatePresence>
                    {showRoomForm && (
                        <motion.div
                            initial={{ opacity: 0, y: 50, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 50, scale: 0.9 }}
                            transition={{ duration: 0.5, type: 'spring' }}
                            className="glass-card"
                            style={{ maxWidth: '600px', margin: '0 auto 50px' }}
                        >
                            <h3 style={{ fontSize: '28px', marginBottom: '25px', textAlign: 'center', color: '#00ccff' }}>
                                Enter Room Details
                            </h3>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <motion.div
                                    initial={{ opacity: 0, x: -50 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.1 }}
                                >
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: '#00ccff' }}>
                                        👤 Your Name
                                    </label>
                                    <input
                                        type="text"
                                        className="glow-input"
                                        placeholder="Enter your name"
                                        value={roomData.name}
                                        onChange={(e) => setRoomData({ ...roomData, name: e.target.value })}
                                    />
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, x: -50 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.2 }}
                                >
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: '#00ccff' }}>
                                        🚪 Room ID
                                    </label>
                                    <input
                                        type="text"
                                        className="glow-input"
                                        placeholder="Create or enter room ID"
                                        value={roomData.roomId}
                                        onChange={(e) => setRoomData({ ...roomData, roomId: e.target.value })}
                                    />
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, x: -50 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.3 }}
                                >
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: '#00ccff' }}>
                                        🔒 Password
                                    </label>
                                    <input
                                        type="password"
                                        className="glow-input"
                                        placeholder="Set or enter password"
                                        value={roomData.password}
                                        onChange={(e) => setRoomData({ ...roomData, password: e.target.value })}
                                    />
                                </motion.div>

                                <motion.button
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.4 }}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="glow-btn"
                                    onClick={handleRoomChat}
                                    style={{ width: '100%', marginTop: '10px' }}
                                >
                                    Enter Room 🚀
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Features Section */}
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.5, duration: 0.8 }}
                >
                    <h3 style={{ textAlign: 'center', fontSize: '32px', marginBottom: '40px', color: '#00ccff' }}>
                        Why Choose Let'sMeet?
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '25px' }}>
                        {[
                            { icon: '🎥', title: 'HD Quality', desc: 'Crystal clear video and audio' },
                            { icon: '🤖', title: 'AI Assistant', desc: 'Smart AI-powered chatbot' },
                            { icon: '⚡', title: 'Lightning Fast', desc: 'Instant connections worldwide' },
                            { icon: '🔒', title: 'Secure & Private', desc: 'End-to-end encryption' },
                            { icon: '🌐', title: 'No Download', desc: 'Works right in your browser' },
                            { icon: '💯', title: '100% Free', desc: 'Completely free forever' }
                        ].map((feature, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 1.6 + idx * 0.1 }}
                                whileHover={{ y: -10 }}
                                className="feature-card"
                            >
                                <div style={{ fontSize: '48px', marginBottom: '15px' }}>{feature.icon}</div>
                                <h4 style={{ fontSize: '20px', marginBottom: '10px', color: '#00ccff' }}>{feature.title}</h4>
                                <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.7)' }}>{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default Home;