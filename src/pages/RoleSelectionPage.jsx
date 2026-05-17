import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Stethoscope, User } from 'lucide-react';

const RoleSelectionPage = () => {
  const navigate = useNavigate();
  const { setSelectedRole } = useAuth();

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    if (role === 'doctor') {
      navigate('/doctor-signup');
    } else {
      navigate('/client-signup');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900 p-4">
      <div className="max-w-3xl w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-slate-700">
        <div className="p-8 md:p-12 text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">Choose your role</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-10 text-lg">Select how you want to use SportMedConnect.</p>
          
          <div className="grid md:grid-cols-2 gap-6">
            <button
              onClick={() => handleSelectRole('doctor')}
              className="group flex flex-col items-center p-8 rounded-xl border-2 border-gray-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-700/50 transition-all duration-300"
            >
              <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-slate-700 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Stethoscope className="w-10 h-10 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Medical Service Provider</h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Browse events and offer your medical services.</p>
            </button>

            <button
              onClick={() => handleSelectRole('client')}
              className="group flex flex-col items-center p-8 rounded-xl border-2 border-gray-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-700/50 transition-all duration-300"
            >
              <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-slate-700 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <User className="w-10 h-10 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Event Organizer</h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Create events and hire qualified medical service providers.</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionPage;