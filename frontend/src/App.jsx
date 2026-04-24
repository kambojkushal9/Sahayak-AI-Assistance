import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Layout/Navbar';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import SchemesPage from './pages/SchemesPage';
import EligibilityPage from './pages/EligibilityPage';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-dark-950 bg-animated-gradient">
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/schemes" element={<SchemesPage />} />
          <Route path="/check" element={<EligibilityPage />} />
        </Routes>
      </div>
    </Router>
  );
}
