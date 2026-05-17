import React, { useState, useContext, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LanguageContext } from '@/contexts/LanguageContext';
import { useRole } from '@/contexts/RoleContext';
import AuthPopup from '@/components/AuthPopup';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, User } from 'lucide-react';
import RoleSwitcher from '@/components/RoleSwitcher';

const Header = () => {
  const { currentUser, logout } = useAuth();
  const { currentRole } = useRole();
  const { language } = useContext(LanguageContext);
  const navigate = useNavigate();
  const [showAuth, setShowAuth] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setIsDropdownOpen(false);
    navigate('/');
  };

  const handleProfileClick = () => {
    navigate('/profile');
    setIsDropdownOpen(false);
  };

  return (
    <>
      <header className="bg-background border-b border-border shadow-sm sticky top-0 z-50 h-[60px] md:h-[64px] flex items-center px-4 md:px-6 lg:px-8 transition-all">
        <div className="w-full mx-auto flex items-center justify-between">
          <h1
            onClick={() => navigate('/')}
            className="text-foreground font-bold text-[18px] md:text-[20px] leading-none cursor-pointer tracking-tight flex items-center gap-2"
          >
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">M</div>
            <span className="hidden sm:inline">SportMedConnect</span>
          </h1>

          {currentUser ? (
            <div className="flex items-center gap-4">
              <RoleSwitcher key={`role-switcher-${currentRole}`} />

              <div className="relative" ref={dropdownRef}>
                <div
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <div className="hidden md:flex flex-col justify-center items-end min-w-0">
                    <span className="text-foreground text-[14px] font-semibold leading-tight truncate group-hover:text-primary transition-colors">{currentUser.full_name || currentUser.name}</span>
                    <span className="text-muted-foreground text-[12px] font-medium leading-tight truncate mt-[2px]">{currentUser.email || 'User'}</span>
                  </div>
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-full border border-border overflow-hidden group-hover:ring-2 group-hover:ring-primary/20 transition-all shadow-sm bg-secondary">
                    {currentUser.avatar_url ? (
                      <img src={currentUser.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground font-bold text-sm">
                        {(currentUser.full_name || currentUser.name || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 top-full mt-2 w-[200px] bg-card rounded-lg shadow-xl border border-border py-1 z-50 overflow-hidden max-w-[calc(100vw-24px)]"
                    >
                      <button
                        onClick={handleProfileClick}
                        className="w-full px-4 py-3 text-left text-[14px] text-foreground hover:bg-secondary flex items-center gap-2.5 transition-colors font-medium"
                      >
                        <User className="w-4 h-4 text-muted-foreground" /> My profile
                      </button>
                      <div className="h-[1px] w-full bg-border my-1" />
                      <button
                        onClick={handleLogout}
                        className="w-full px-4 py-3 text-left text-[14px] text-destructive hover:bg-destructive/10 flex items-center gap-2.5 transition-colors font-medium"
                      >
                        <LogOut className="w-4 h-4 text-destructive" /> Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setShowAuth(true)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg h-10 px-6 transition-all shadow-sm"
              >
                {language === 'en' ? 'Sign in' : 'Увійти'}
              </Button>
            </div>
          )}
        </div>
      </header>
      {showAuth && <AuthPopup onClose={() => setShowAuth(false)} />}
    </>
  );
};

export default Header;