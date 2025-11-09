import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SessionHost } from './components/SessionHost';
import { SessionViewer } from './components/SessionViewer';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SessionHost />} />
        <Route path="/session/:sessionId" element={<SessionViewer />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

