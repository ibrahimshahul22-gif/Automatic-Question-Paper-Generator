import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Subjects from './pages/Subjects';
import UploadMaterial from './pages/UploadMaterial';
import Generator from './pages/Generator';
import Preview from './pages/Preview';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="upload" element={<UploadMaterial />} />
          <Route path="generate" element={<Generator />} />
          <Route path="preview" element={<Preview />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
