import React, { useState, PropsWithChildren } from 'react';
import { MemoryRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import StudentPortal from './pages/StudentPortal';
import ActivityDetails from './pages/ActivityDetails';
import { UserRole } from './types';

// Mock Login Component for simplicity
const Login: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'admin') {
      onLogin();
    } else {
      setError('Invalid password. Try "admin"');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-slate-900">Teacher Sign in</h2>
          <p className="mt-2 text-center text-sm text-slate-600">
             Use password <strong>admin</strong> to access the dashboard.
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-slate-300 placeholder-slate-500 text-slate-900 focus:outline-none focus:ring-brand-500 focus:border-brand-500 focus:z-10 sm:text-sm"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
            >
              Sign in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Protected Route Wrapper
const ProtectedRoute = ({ isAllowed, children }: PropsWithChildren<{ isAllowed: boolean }>) => {
  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AppContent: React.FC = () => {
    const [userRole, setUserRole] = useState<UserRole>(UserRole.GUEST);

    const handleLogin = () => {
        setUserRole(UserRole.TEACHER);
    };

    const handleLogout = () => {
        setUserRole(UserRole.GUEST);
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <Navbar isTeacher={userRole === UserRole.TEACHER} onLogout={handleLogout} />
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/student" element={<StudentPortal />} />
                <Route path="/activity/:id" element={<ActivityDetails />} />
                <Route 
                    path="/login" 
                    element={userRole === UserRole.TEACHER ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />} 
                />
                <Route 
                    path="/dashboard" 
                    element={
                        <ProtectedRoute isAllowed={userRole === UserRole.TEACHER}>
                            <Dashboard />
                        </ProtectedRoute>
                    } 
                />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </div>
    );
}

const App: React.FC = () => {
  return (
    <Router>
        <AppContent />
    </Router>
  );
};

export default App;