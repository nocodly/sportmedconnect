import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Stethoscope, Briefcase, ChevronRight, CheckCircle2 } from 'lucide-react';
import AuthPopup from '@/components/AuthPopup';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const HomePage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [authPopupConfig, setAuthPopupConfig] = useState({ open: false, role: null, isLogin: false });

  useEffect(() => {
    if (currentUser) {
      navigate('/dashboard');
    }
  }, [currentUser, navigate]);

  const openAuth = (role = null, isLogin = false) => {
    if (isLogin) {
      setAuthPopupConfig({ open: true, role, isLogin: true });
    } else {
      navigate('/signup');
    }
  };

  return (
    <>
      <Helmet>
        <title>SportMedConnect · Medical staffing for sports events</title>
        <meta
          name="description"
          content="SportMedConnect helps event organizers find medical service providers for sports events, and helps providers discover event work opportunities."
        />
      </Helmet>

      <div className="min-h-screen bg-white flex flex-col items-center relative">
        <header className="absolute top-0 w-full flex justify-between items-center px-6 py-6 md:px-12 max-w-7xl z-50">
          <div className="font-black text-2xl tracking-tighter text-blue-600">SportMedConnect</div>
          <Button
            onClick={() => navigate('/login')}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl px-6 transition-colors shadow-sm"
          >
            Sign in
          </Button>
        </header>

        <section className="w-full max-w-7xl px-6 pt-32 pb-32 flex flex-col items-center text-center relative">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 font-bold px-4 py-2 rounded-full border border-blue-100 mb-8 animate-bounce shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            Built for sports event medical staffing
          </div>

          <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-slate-900 max-w-4xl leading-[0.9] mb-8">
            Find the right <span className="text-blue-600">medical provider</span> for every sports event.
          </h1>

          <p className="text-xl md:text-2xl text-slate-600 font-semibold max-w-2xl px-4 leading-relaxed mb-12">
            SportMedConnect connects event organizers with doctors, paramedics, physiotherapists, and other medical service providers for tournaments, races, camps, and live sports events.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
            <Button
              onClick={() => openAuth()}
              className="bg-blue-600 hover:bg-blue-700 text-white font-black h-16 rounded-2xl text-lg flex-1 shadow-xl shadow-blue-500/20"
            >
              Get started <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              variant="outline"
              onClick={() => openAuth()}
              className="border-slate-200 text-slate-700 font-black h-16 rounded-2xl text-lg flex-1 hover:bg-slate-50"
            >
              Join as Provider
            </Button>
          </div>

        </section>

        <section className="w-full bg-slate-50 py-32 flex flex-col items-center border-y border-slate-100">
          <div className="w-full max-w-6xl px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Choose your role</h2>
              <p className="text-slate-500 font-bold text-lg">Choose how you want to use the platform.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div
                onClick={() => openAuth()}
                className="group cursor-pointer bg-white border border-slate-200 rounded-[3rem] p-12 transition-all hover:shadow-2xl hover:border-blue-400 hover:-translate-y-2"
              >
                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mb-8 shadow-sm transition-transform group-hover:scale-110">
                  <Stethoscope className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-3xl font-black text-slate-900 mb-4">Medical Service Provider</h3>
                <p className="text-slate-500 font-bold text-lg mb-8 leading-relaxed">
                  Create a provider profile, receive direct offers, apply to events, and manage your accepted assignments in one place.
                </p>
                <div className="flex flex-col gap-3 mb-10">
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Apply to published events</div>
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Accept direct job offers</div>
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Show specialties and sports experience</div>
                </div>
                <Button className="w-full h-14 bg-slate-900 hover:bg-blue-600 text-white font-black rounded-2xl transition-colors">Sign up as Provider</Button>
              </div>

              <div
                onClick={() => openAuth()}
                className="group cursor-pointer bg-white border border-slate-200 rounded-[3rem] p-12 transition-all hover:shadow-2xl hover:border-blue-400 hover:-translate-y-2"
              >
                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mb-8 shadow-sm transition-transform group-hover:scale-110">
                  <Briefcase className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-3xl font-black text-slate-900 mb-4">Event Organizer</h3>
                <p className="text-slate-500 font-bold text-lg mb-8 leading-relaxed">
                  Publish your event, review applications, send direct offers, and choose the right provider for your venue, sport type, and schedule.
                </p>
                <div className="flex flex-col gap-3 mb-10">
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Publish and manage events</div>
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Review applications and offers</div>
                  <div className="flex items-center gap-3 font-bold text-slate-700"><CheckCircle2 className="w-5 h-5 text-emerald-500" /> Contact selected providers directly</div>
                </div>
                <Button className="w-full h-14 bg-slate-900 hover:bg-blue-600 text-white font-black rounded-2xl transition-colors">Create event</Button>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full py-24 flex flex-col items-center">
          <div className="w-full max-w-6xl px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">How it works</h2>
              <p className="text-slate-500 font-bold text-lg">A simple workflow for organizers and providers.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 font-black text-lg flex items-center justify-center mb-6">1</div>
                <h3 className="text-2xl font-black text-slate-900 mb-3">Create or join</h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Organizers create events with sport type, venue, schedule, and rate. Providers create a profile with specialties, sports experience, and availability.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 font-black text-lg flex items-center justify-center mb-6">2</div>
                <h3 className="text-2xl font-black text-slate-900 mb-3">Review and respond</h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Providers can apply to published events, and organizers can review applications or send direct job offers to the right medical professionals.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 font-black text-lg flex items-center justify-center mb-6">3</div>
                <h3 className="text-2xl font-black text-slate-900 mb-3">Confirm and coordinate</h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Once a provider is selected, both sides can confirm the assignment, receive updates by email, and continue communication through the platform.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full py-16 flex flex-col items-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 bg-slate-50 px-10 py-5 rounded-3xl border border-slate-100 shadow-sm">
            <span className="text-slate-600 font-bold text-lg">Ready to organize safer sports events?</span>
            <button
              onClick={() => openAuth(null, true)}
              className="text-blue-600 font-black text-lg hover:underline underline-offset-8"
            >
              Sign in to your account
            </button>
          </div>
          <p className="mt-12 text-slate-400 font-bold tracking-tight">&copy; 2026 SportMedConnect</p>
        </section>

        <AuthPopup
          open={authPopupConfig.open}
          onClose={() => setAuthPopupConfig((prev) => ({ ...prev, open: false }))}
          selectedRole={authPopupConfig.role}
          initialShowLogin={authPopupConfig.isLogin}
        />
      </div>
    </>
  );
};

export default HomePage;