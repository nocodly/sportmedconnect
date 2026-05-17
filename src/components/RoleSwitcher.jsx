import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '@/contexts/RoleContext';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

const RoleSwitcher = () => {
  const { currentRole, switchRole } = useRole();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSwitching, setIsSwitching] = useState(false);
  const switchTimeoutRef = useRef(null);

  if (!currentUser?.id) return null;

  const isDoctor = currentRole === 'doctor';

  const handleToggle = async (checked) => {
    if (isSwitching) {
      return;
    }

    if (switchTimeoutRef.current) {
      clearTimeout(switchTimeoutRef.current);
    }

    try {
      setIsSwitching(true);

      const newRole = checked ? 'doctor' : 'client';

      await switchRole(newRole);

      toast({
        title: 'Success',
        description: `Switched to ${newRole === 'doctor' ? 'provider' : 'organizer'} mode.`,
        duration: 2000,
      });

      switchTimeoutRef.current = setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 100);
    } catch (err) {
      console.error('[RoleSwitcher] Toggle failed:', err);

      if (!err.message?.includes('Database') && !err.message?.includes('role')) {
        toast({
          title: 'Role Switch Failed',
          description: 'Unable to switch roles. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setTimeout(() => {
        setIsSwitching(false);
      }, 500);
    }
  };

  return (
    <div className={`flex items-center space-x-3 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200 transition-opacity ${isSwitching ? 'opacity-70 pointer-events-none' : ''}`}>
      <Label htmlFor="role-mode" className={`text-xs font-bold cursor-pointer transition-colors ${!isDoctor ? 'text-blue-600' : 'text-slate-400'}`}>
        Organizer
      </Label>

      <div className="relative flex items-center justify-center">
        {isSwitching ? (
          <Loader2 className="w-5 h-5 animate-spin text-blue-600 mx-2" />
        ) : (
          <Switch
            id="role-mode"
            checked={isDoctor}
            onCheckedChange={handleToggle}
            disabled={isSwitching}
            className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-blue-500 h-5 w-9 disabled:opacity-50"
          />
        )}
      </div>

      <Label htmlFor="role-mode" className={`text-xs font-bold cursor-pointer transition-colors ${isDoctor ? 'text-emerald-600' : 'text-slate-400'}`}>
        Provider
      </Label>
    </div>
  );
};

export default RoleSwitcher;