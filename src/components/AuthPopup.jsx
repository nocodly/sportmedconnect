import React, { useState, useEffect, useContext } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { LanguageContext } from '@/contexts/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { getCitiesList, getSpecialtyList } from '@/utils/storageUtils';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

// Extracted InputField component to prevent freezing on re-render
const InputField = ({ name, type, placeholder, value, onChange, error }) => (
  <div className="relative">
    <input
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={cn(
        "w-full h-[42px] bg-white border rounded-lg px-[14px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all font-medium text-[14px]",
        error ? "border-red-500 focus:border-red-500 focus:ring-red-100" : "border-gray-300 focus:border-blue-500 focus:ring-blue-100"
      )}
    />
    {error && <p className="text-red-500 text-[11px] mt-1 ml-1 absolute -bottom-4 left-0">{error}</p>}
  </div>
);

const AuthPopup = ({ open, onClose, selectedRole, initialShowLogin }) => {
  const { t } = useContext(LanguageContext);
  const { login, signup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoginMode, setIsLoginMode] = useState(initialShowLogin);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    doctor_city: '',
    doctor_specialty: ''
  });
  
  const [errors, setErrors] = useState({});
  const cities = getCitiesList();
  const specialties = getSpecialtyList();

  useEffect(() => {
    if (open) {
      setIsLoginMode(initialShowLogin);
      setFormData({ name: '', email: '', password: '', confirmPassword: '', doctor_city: '', doctor_specialty: '' });
      setErrors({});
    }
  }, [open, initialShowLogin]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateLogin = () => {
    let newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!isValidEmail(formData.email)) newErrors.email = 'Invalid email format';
    
    if (!formData.password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignup = () => {
    let newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Full Name is required';
    
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!isValidEmail(formData.email)) newErrors.email = 'Invalid email format';
    
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    
    if (selectedRole === 'doctor') {
      if (!formData.doctor_city) {
        newErrors.doctor_city = t('errSelectCity') || 'Please select a city';
      }
      if (!formData.doctor_specialty) {
        newErrors.doctor_specialty = 'Please select your specialty';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (isLoginMode) {
        if (!validateLogin()) {
          setIsSubmitting(false);
          return;
        }
        const result = await login(formData.email, formData.password);
        if (result.success) {
          toast({ title: 'Signed in', description: 'Welcome back to SportMedConnect.' });
          onClose();
          navigate('/dashboard');
        } else {
          setErrors({ submit: result.error || 'Login failed' });
        }
      } else {
        if (!validateSignup()) {
          setIsSubmitting(false);
          return;
        }
        const roleToUse = selectedRole || 'client';
        const profileData = roleToUse === 'doctor'
          ? {
              full_name: formData.name,
              role: roleToUse,
              city: formData.doctor_city,
              doctor_speciality: formData.doctor_specialty,
            }
          : {
              full_name: formData.name,
              role: roleToUse,
            };

        const result = await signup(formData.email, formData.password, profileData);
        if (result.success) {
          toast({
            title: 'Account created',
            description: result.requiresEmailConfirmation
              ? 'Your account was created. Please check your email to confirm it.'
              : 'Your account was created successfully.'
          });
          setFormData({ name: '', email: '', password: '', confirmPassword: '', doctor_city: '', doctor_specialty: '' });
          onClose();
          navigate(result.requiresEmailConfirmation ? '/login' : '/dashboard');
        } else {
          setErrors({ submit: result.error || 'Signup failed' });
        }
      }
    } catch (error) {
      setErrors({ submit: 'An unexpected error occurred' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    if (isLoginMode) return t('login') || 'Sign in';
    return selectedRole === 'doctor' ? 'Sign up as Medical Service Provider' : 'Sign up as Event Organizer';
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-white border-[rgba(0,0,0,0.08)] text-gray-900 max-w-[400px] w-[95vw] p-8 rounded-[16px] shadow-[0_10px_25px_rgba(0,0,0,0.1)] max-h-[90vh] overflow-y-auto">
        <DialogTitle className="text-[20px] font-bold text-center mb-6 text-gray-900">
          {getTitle()}
        </DialogTitle>

        <AnimatePresence mode="wait">
          <motion.div
            key={isLoginMode ? 'login' : 'signup'}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <form onSubmit={handleSubmit} className="space-y-[16px] pb-4">
              
              {!isLoginMode && (
                <InputField 
                  name="name" 
                  type="text" 
                  placeholder={t('name') || "Full name"} 
                  value={formData.name}
                  onChange={handleChange}
                  error={errors.name}
                />
              )}

              <InputField 
                name="email" 
                type="email" 
                placeholder={t('email') || "Email address"} 
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
              />
              
              <InputField 
                name="password" 
                type="password" 
                placeholder={t('password') || "Password"} 
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
              />

              {!isLoginMode && (
                <InputField 
                  name="confirmPassword" 
                  type="password" 
                  placeholder={t('confirmPassword') || "Confirm password"} 
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                />
              )}

              {!isLoginMode && selectedRole === 'doctor' && (
                <>
                  <div className="relative pt-2">
                    <label className="block text-[12px] font-semibold text-gray-700 mb-[6px]">{t('yourCity') || 'Your City'}</label>
                    <select
                      name="doctor_city"
                      value={formData.doctor_city}
                      onChange={handleChange}
                      className={cn(
                        "w-full h-[42px] bg-white border rounded-lg px-[14px] text-gray-900 focus:outline-none transition-all appearance-none font-medium text-[14px]",
                        errors.doctor_city ? "border-red-500 focus:ring-2 focus:ring-red-100" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      )}
                    >
                      <option value="" disabled>{t('selectYourCity') || 'Select your city'}</option>
                      {cities.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                    {errors.doctor_city && <p className="text-red-500 text-[11px] mt-1 ml-1">{errors.doctor_city}</p>}
                  </div>

                  <div className="relative pt-2">
                    <label className="block text-[12px] font-semibold text-gray-700 mb-[6px]">Your Specialty</label>
                    <select
                      name="doctor_specialty"
                      value={formData.doctor_specialty}
                      onChange={handleChange}
                      className={cn(
                        "w-full h-[42px] bg-white border rounded-lg px-[14px] text-gray-900 focus:outline-none transition-all appearance-none font-medium text-[14px]",
                        errors.doctor_specialty ? "border-red-500 focus:ring-2 focus:ring-red-100" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      )}
                    >
                      <option value="" disabled>Select your specialty</option>
                      {specialties.map(spec => (
                        <option key={spec} value={spec}>{spec}</option>
                      ))}
                    </select>
                    {errors.doctor_specialty && <p className="text-red-500 text-[11px] mt-1 ml-1">{errors.doctor_specialty}</p>}
                  </div>
                </>
              )}

              {errors.submit && (
                <div className="pt-2">
                  <p className="text-red-500 text-[12px] text-center font-medium">{errors.submit}</p>
                </div>
              )}

              <div className="pt-[8px]">
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Processing...' : (isLoginMode ? (t('login') || 'Sign in') : (t('signup') || 'Sign up'))}
                </Button>
              </div>
            </form>

            <div className="text-center mt-2">
              <button
                type="button"
                onClick={() => setIsLoginMode(!isLoginMode)}
                className="text-[14px] text-blue-600 hover:text-blue-700 transition-colors font-medium p-2"
              >
                {isLoginMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};

export default AuthPopup;