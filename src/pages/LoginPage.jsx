import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

const LoginPage = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      toast({ title: 'Validation error', description: 'This field is required.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const result = await login(formData.email, formData.password);

    if (result.success) {
      toast({ title: 'Signed in', description: 'Welcome back to SportMedConnect.' });

      const dashboardRoute = '/dashboard';
      let from = location.state?.from?.pathname;

      if (!from || from === '/') {
        from = dashboardRoute;
      }

      navigate(from, { replace: true });
    } else {
      toast({
        title: 'Sign in failed',
        description: result.error || 'Incorrect email or password.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <>
      <Helmet>
        <title>Sign in · SportMedConnect</title>
        <meta name="description" content="Sign in to your SportMedConnect account to manage events, applications, and assignments." />
      </Helmet>

      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-900">
        <div className="w-full max-w-md bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Sign in</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Access your SportMedConnect account.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Email</Label>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                placeholder="john@example.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700 dark:text-slate-300">Password</Label>
              <Input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                placeholder="Password"
                required
              />
            </div>

            <Button type="submit" className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white py-6" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-700 pt-6">
            Don't have an account? <Link to="/signup" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Sign up</Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default LoginPage;