import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { sendWelcomeEmail } from '@/utils/emailService';

const specialties = [
  "General Practice",
  "Sports Medicine",
  "Orthopedics",
  "Traumatology",
  "Cardiology",
  "Physiotherapy",
  "Emergency Medicine"
];

const DoctorSignupForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({ 
    email: '', password: '', confirmPassword: '',
    full_name: '', city: '', phone: '', doctor_speciality: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const validateForm = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password || formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!formData.full_name.trim()) newErrors.full_name = 'Full Name is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.doctor_speciality) newErrors.doctor_speciality = 'Specialty is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!validateForm()) {
      toast({ title: 'Validation Error', description: 'Please check the form for errors.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    const result = await signup(formData.email, formData.password, {
      full_name: formData.full_name,
      role: 'doctor',
      city: formData.city,
      phone: formData.phone,
      doctor_speciality: formData.doctor_speciality
    });

    if (result.success) {
      toast({
        title: 'Success',
        description: result.requiresEmailConfirmation
          ? 'Account created. Please confirm your email before logging in.'
          : 'Provider account created successfully.',
      });
      
      try {
        const emailRes = await sendWelcomeEmail(formData.email, formData.full_name, 'doctor');
        if (!emailRes.success) {
          console.error('Welcome email failed:', emailRes.error);
          toast({ title: 'Notice', description: 'Account created, but welcome email failed to send.' });
        }
      } catch (emailErr) {
        console.error('Welcome email error:', emailErr);
        toast({ title: 'Notice', description: 'Account created, but welcome email failed to send.' });
      }

      if (onSuccess) onSuccess(result);

      navigate(result.requiresEmailConfirmation ? '/login' : '/dashboard');
    } else {
      toast({ title: 'Registration Failed', description: result.error, variant: 'destructive' });
      setErrors({ form: result.error });
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5">
        <div className="space-y-2">
          <Label>Full Name *</Label>
          <Input name="full_name" value={formData.full_name} onChange={handleChange} />
          {errors.full_name && <p className="text-red-500 text-xs">{errors.full_name}</p>}
        </div>
        <div className="space-y-2">
          <Label>Email Address *</Label>
          <Input name="email" type="email" value={formData.email} onChange={handleChange} />
          {errors.email && <p className="text-red-500 text-xs">{errors.email}</p>}
        </div>
        <div className="space-y-2">
          <Label>Password *</Label>
          <Input name="password" type="password" value={formData.password} onChange={handleChange} />
          {errors.password && <p className="text-red-500 text-xs">{errors.password}</p>}
        </div>
        <div className="space-y-2">
          <Label>Confirm Password *</Label>
          <Input name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleChange} />
          {errors.confirmPassword && <p className="text-red-500 text-xs">{errors.confirmPassword}</p>}
        </div>
        <div className="space-y-2">
          <Label>City *</Label>
          <Input name="city" value={formData.city} onChange={handleChange} />
          {errors.city && <p className="text-red-500 text-xs">{errors.city}</p>}
        </div>
        <div className="space-y-2">
          <Label>Phone (Optional)</Label>
          <Input name="phone" value={formData.phone} onChange={handleChange} />
        </div>
        <div className="space-y-2">
          <Label>Medical Specialty *</Label>
          <Select onValueChange={(value) => setFormData({ ...formData, doctor_speciality: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select specialty" />
            </SelectTrigger>
            <SelectContent>
              {specialties.map(spec => (
                <SelectItem key={spec} value={spec}>{spec}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.doctor_speciality && <p className="text-red-500 text-xs">{errors.doctor_speciality}</p>}
        </div>
      </div>

      {errors.form && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md">{errors.form}</div>}

      <Button type="submit" className="w-full mt-6" disabled={isSubmitting}>
        {isSubmitting ? 'Creating Account...' : 'Create Account'}
      </Button>
    </form>
  );
};

export default DoctorSignupForm;