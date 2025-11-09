import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import RandomChat from './components/RandomChat';
import RoomChat from './components/RoomChat';
import './index.css';

function App() {
    return (
        <Router>
            <div className="App">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/random" element={<RandomChat />} />
                    <Route path="/room" element={<RoomChat />} />
                </Routes>
            </div>
        </Router>
    );
}

export default App;