import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Dumbbell, LayoutDashboard, LogOut, GraduationCap, School } from 'lucide-react';

interface NavbarProps {
  isTeacher: boolean;
  onLogout: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ isTeacher, onLogout }) => {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:bg-slate-50';

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-3">
             <div className="bg-brand-600 p-2 rounded-lg">
                <Dumbbell className="h-6 w-6 text-white" />
             </div>
             <Link to="/" className="text-xl font-bold text-slate-900 tracking-tight">
               Ecole Les Emeraudes
             </Link>
          </div>

          <div className="flex items-center space-x-4">
            {!isTeacher ? (
              <>
                 <Link 
                  to="/student" 
                  className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/student')}`}
                >
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Student Portal
                </Link>
                <Link 
                  to="/login" 
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-colors"
                >
                  Teacher Login
                </Link>
              </>
            ) : (
              <>
                 <Link 
                  to="/dashboard" 
                  className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/dashboard')}`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Dashboard
                </Link>
                <button
                  onClick={onLogout}
                  className="flex items-center px-4 py-2 rounded-md text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;