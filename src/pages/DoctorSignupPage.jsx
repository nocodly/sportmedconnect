import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { sendWelcomeEmail } from '@/utils/emailService';

const specialties = [
  'General Practice',
  'Sports Medicine',
  'Orthopedics',
  'Traumatology',
  'Cardiology',
  'Physiotherapy',
  'Emergency Medicine',
];

const DoctorSignupPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    city: '',
    phone: '',
    doctor_speciality: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) newErrors.email = 'This field is required.';
    if (!formData.password || formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters.';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';
    if (!formData.full_name.trim()) newErrors.full_name = 'This field is required.';
    if (!formData.city.trim()) newErrors.city = 'This field is required.';
    if (!formData.doctor_speciality) newErrors.doctor_speciality = 'This field is required.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) {
      toast({ title: 'Validation error', description: 'Please check the form for errors.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const result = await signup(formData.email, formData.password, {
      full_name: formData.full_name,
      role: 'doctor',
      city: formData.city,
      phone: formData.phone,
      doctor_speciality: formData.doctor_speciality,
    });

    if (result.success) {
      toast({
        title: 'Success',
        description: result.requiresEmailConfirmation
          ? 'Account created. Please confirm your email before logging in.'
          : 'Provider account created successfully.',
      });

      try {
        await sendWelcomeEmail(formData.email, formData.full_name, 'doctor');
      } catch (emailErr) {
        console.error('Welcome email failed:', emailErr);
      }

      navigate(result.requiresEmailConfirmation ? '/login' : '/dashboard');
    } else {
      toast({
        title: 'Sign up failed',
        description: result.error || 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
      setErrors({ form: result.error });
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-900">
      <div className="w-full max-w-xl bg-white dark:bg-slate-800 p-8 md:p-10 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Sign up as Medical Service Provider</h1>
          <p className="text-slate-500 dark:text-slate-400">Join the SportMedConnect provider network.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Full name *</Label>
              <Input name="full_name" value={formData.full_name} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              {errors.full_name && <p className="text-red-500 text-xs">{errors.full_name}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Email *</Label>
              <Input name="email" type="email" value={formData.email} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              {errors.email && <p className="text-red-500 text-xs">{errors.email}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Password *</Label>
              <Input name="password" type="password" value={formData.password} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              {errors.password && <p className="text-red-500 text-xs">{errors.password}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Confirm password *</Label>
              <Input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              {errors.confirmPassword && <p className="text-red-500 text-xs">{errors.confirmPassword}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">City *</Label>
              <Input name="city" value={formData.city} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              {errors.city && <p className="text-red-500 text-xs">{errors.city}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Phone (optional)</Label>
              <Input name="phone" value={formData.phone} onChange={handleChange} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-700 dark:text-slate-300">Specialty *</Label>
            <Select onValueChange={(value) => setFormData({ ...formData, doctor_speciality: value })}>
              <SelectTrigger className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                <SelectValue placeholder="Select specialty" />
              </SelectTrigger>
              <SelectContent>
                {specialties.map((spec) => (
                  <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.doctor_speciality && <p className="text-red-500 text-xs">{errors.doctor_speciality}</p>}
          </div>

          {errors.form && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-md">{errors.form}</div>}

          <Button type="submit" className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white py-6" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Sign up'}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400 pt-6 border-t border-slate-100 dark:border-slate-700">
          Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default DoctorSignupPage;