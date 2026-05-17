import React from 'react';
import { NavLink } from 'react-router-dom';
import { User, MapPin, ClipboardList, Calendar, Plus, Users, LayoutDashboard, MessageCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/contexts/RoleContext';
import { useUnreadChats } from '@/hooks/useUnreadChats';

const MobileNavigation = () => {
  const { currentUser } = useAuth();
  const { currentRole } = useRole();
  const { unreadCount } = useUnreadChats();

  if (!currentUser) return null;

  const doctorLinks = [
    // { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/events', icon: MapPin, label: 'Browse' },
    { to: '/orders', icon: ClipboardList, label: 'My applications' },
    // { to: '/dashboard/chats', icon: MessageCircle, label: 'Chats', badge: unreadCount },
    { to: '/profile', icon: User, label: 'My profile' },
  ];

  const clientLinks = [
    // { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/create-event', icon: Plus, label: 'Create' },
    { to: '/my-events', icon: Calendar, label: 'My events' },
    { to: '/doctors', icon: Users, label: 'Providers' },
    // { to: '/dashboard/chats', icon: MessageCircle, label: 'Chats', badge: unreadCount },
    { to: '/profile', icon: User, label: 'My profile' },
  ];

  const links = currentRole === 'doctor' ? doctorLinks : clientLinks;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 pb-safe shadow-[0_-4px_10px_rgba(0,0,0,0.03)]">
      <div className="flex h-[60px] md:h-[70px] w-full justify-between items-center px-2 gap-1 overflow-x-auto">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center min-w-[44px] min-h-[44px] flex-1 transition-all duration-200 ${
                  isActive ? 'text-primary font-extrabold' : 'text-muted-foreground hover:text-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative flex items-center justify-center mb-1">
                    <Icon 
                      className={`w-[20px] h-[20px] md:w-[24px] md:h-[24px] ${
                        isActive ? 'text-primary' : 'text-muted-foreground'
                      }`} 
                    />
                    {link.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-destructive text-destructive-foreground text-[10px] font-bold w-[18px] h-[18px] flex items-center justify-center rounded-full border-2 border-background shadow-sm">
                        {link.badge > 99 ? '99+' : link.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] md:text-[12px] font-bold tracking-tight truncate w-full text-center px-1">
                    {link.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNavigation;