import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Stethoscope, Briefcase } from 'lucide-react';
import DoctorSignupForm from '@/components/DoctorSignupForm';
import ClientSignupForm from '@/components/ClientSignupForm';

const UnifiedSignupPage = () => {
  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState(null);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep(2);
  };

  const handleBack = () => {
    setStep(1);
    setSelectedRole(null);
  };

  return (
    <>
      <Helmet>
        <title>Sign up · SportMedConnect</title>
        <meta name="description" content="Create your SportMedConnect account as a medical service provider or event organizer." />
      </Helmet>

      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 py-12">
        <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200 p-8 md:p-12 overflow-hidden transition-all duration-300">
          
          {step === 1 && (
            <div className="animate-in fade-in zoom-in duration-300">
              <div className="text-center mb-10">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
                  <span className="text-white font-black text-2xl tracking-wider">SMC</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">Join SportMedConnect</h1>
                <p className="text-slate-500 font-medium">Select your account type to get started.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <button
                  onClick={() => handleRoleSelect('doctor')}
                  className="group flex flex-col items-center p-8 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 hover:shadow-lg transition-all duration-300 text-left items-start"
                >
                  <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Stethoscope className="w-7 h-7 text-blue-600" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-2">Medical Service Provider</h2>
                  <p className="text-slate-500 text-sm leading-relaxed">Browse events, apply for work, and manage your assignments.</p>
                </button>

                <button
                  onClick={() => handleRoleSelect('client')}
                  className="group flex flex-col items-center p-8 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 hover:shadow-lg transition-all duration-300 text-left items-start"
                >
                  <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Briefcase className="w-7 h-7 text-blue-600" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-2">Event Organizer</h2>
                  <p className="text-slate-500 text-sm leading-relaxed">Create events and connect with medical service providers.</p>
                </button>
              </div>
            </div>
          )}

          {step === 2 && selectedRole === 'doctor' && (
            <div className="animate-in slide-in-from-right-8 duration-300">
              <DoctorSignupForm onBack={handleBack} />
            </div>
          )}

          {step === 2 && selectedRole === 'client' && (
            <div className="animate-in slide-in-from-right-8 duration-300">
              <ClientSignupForm onBack={handleBack} />
            </div>
          )}

          <div className="mt-8 text-center text-sm font-medium text-slate-500 pt-8 border-t border-slate-100">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-bold hover:underline">
              Sign in here
            </Link>
          </div>

        </div>
      </div>
    </>
  );
};

export default UnifiedSignupPage;