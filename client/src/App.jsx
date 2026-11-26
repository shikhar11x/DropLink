import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import SharePage from './pages/SharePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/s/:shareId" element={<SharePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}