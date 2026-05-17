import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Stethoscope, Briefcase } from 'lucide-react';
import AuthPopup from '@/components/AuthPopup';
import { useAuth } from '@/hooks/useAuth';

const RolePickerPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [authPopupConfig, setAuthPopupConfig] = useState({ open: false, role: null, isLogin: false });

  useEffect(() => {
    if (currentUser) {
      navigate('/dashboard');
    }
  }, [currentUser, navigate]);

  const openAuth = (role = null, isLogin = false) => {
    setAuthPopupConfig({ open: true, role, isLogin });
  };

  return (
    <>
      <Helmet>
        <title>Welcome · SportMedConnect</title>
        <meta name="description" content="Connecting event organizers with medical service providers." />
      </Helmet>

      <div className="min-h-screen flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden bg-gradient-to-br from-white via-blue-50 to-white">
        
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="w-full max-w-sm flex flex-col items-center z-10">
          
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-600/30">
            <span className="text-white font-black text-2xl tracking-wider">SMC</span>
          </div>

          <h1 className="text-3xl font-black text-gray-900 mb-2 text-center leading-tight">
            Welcome to SportMedConnect
          </h1>
          <p className="text-sm text-gray-500 font-medium text-center mb-8 px-2">
            Connecting event organizers with medical service providers
          </p>

          <div className="w-full space-y-4 mb-8">
            <button
              onClick={() => openAuth('doctor', false)}
              className="w-full h-[120px] bg-white border border-gray-200 rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-gray-900 hover:border-blue-300 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group shadow-sm"
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors border border-blue-100">
                <Stethoscope className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-center">
                <span className="block font-black text-lg group-hover:text-blue-600 transition-colors">I'm a Provider</span>
                <span className="block text-xs text-gray-500 mt-1 font-medium">Browse events and accept work</span>
              </div>
            </button>

            <button
              onClick={() => openAuth('client', false)}
              className="w-full h-[120px] bg-white border border-gray-200 rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-gray-900 hover:border-blue-300 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group shadow-sm"
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors border border-blue-100">
                <Briefcase className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-center">
                <span className="block font-black text-lg group-hover:text-blue-600 transition-colors">I'm an Organizer</span>
                <span className="block text-xs text-gray-500 mt-1 font-medium">Create events and hire providers</span>
              </div>
            </button>
          </div>

          <div className="flex flex-col items-center gap-2 bg-white/50 px-6 py-3 rounded-xl border border-gray-200 shadow-sm backdrop-blur-sm">
            <span className="text-sm font-semibold text-gray-600">Already have an account?</span>
            <button
              onClick={() => openAuth(null, true)}
              className="text-sm text-blue-600 font-bold hover:underline"
            >
              Sign in
            </button>
          </div>
        </div>

        <AuthPopup 
          open={authPopupConfig.open} 
          onClose={() => setAuthPopupConfig(prev => ({ ...prev, open: false }))}
          selectedRole={authPopupConfig.role}
          initialShowLogin={authPopupConfig.isLogin}
        />
      </div>
    </>
  );
};

export default RolePickerPage;