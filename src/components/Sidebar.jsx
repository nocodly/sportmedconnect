import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { User, MapPin, Calendar, Plus, Users, LayoutDashboard, MessageCircle, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/contexts/RoleContext';
import { useUnreadChats } from '@/hooks/useUnreadChats';
import { supabase } from '@/lib/supabaseClient';

const normalizeApplicationStatus = (status, isConfirmedSelection = false) => {
  if (isConfirmedSelection) return 'accepted';
  if (status === 'accepted' || status === 'rejected') return status;
  return 'pending';
};

const Sidebar = () => {
  const { currentUser } = useAuth();
  const { currentRole } = useRole();
  const { unreadCount } = useUnreadChats();
  const [pendingApps, setPendingApps] = useState(0);
  const [pendingClientApps, setPendingClientApps] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const fetchCounts = async () => {
      try {
        if (currentRole === 'doctor') {
          const { data, error } = await supabase
            .from('doctor_applications')
            .select(`
              id,
              status,
              events (
                id,
                confirmed_doctor_id
              )
            `)
            .eq('doctor_id', currentUser.id);
          if (error) throw error;

          const pendingCount = (data || []).filter((app) => {
            const event = Array.isArray(app.events) ? app.events[0] : app.events;
            return normalizeApplicationStatus(app.status, event?.confirmed_doctor_id === currentUser.id) === 'pending';
          }).length;

          setPendingApps(pendingCount);
        } else {
          const { data: userEvents } = await supabase
            .from('events')
            .select('id, confirmed_doctor_id')
            .eq('creator_id', currentUser.id);

          if (userEvents && userEvents.length > 0) {
            const eventIds = userEvents.map(e => e.id);
            const confirmedEventIds = new Set(userEvents.filter((event) => Boolean(event.confirmed_doctor_id)).map((event) => event.id));
            const { data, error } = await supabase
              .from('doctor_applications')
              .select('id, event_id, status')
              .in('event_id', eventIds);

            if (!error) {
              const pendingCount = (data || []).filter((app) => {
                return normalizeApplicationStatus(app.status, confirmedEventIds.has(app.event_id)) === 'pending';
              }).length;

              setPendingClientApps(pendingCount);
            }
          } else {
            setPendingClientApps(0);
          }
        }
      } catch (err) {
        console.error('[Sidebar] Error fetching counts:', err);
      }
    };

    fetchCounts();

    const sub = supabase
      .channel('sidebar_counts_apps')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'doctor_applications'
      }, () => {
        fetchCounts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(sub);
    };
  }, [currentUser, currentRole]);

  if (!currentUser) return null;

  const doctorLinks = [
    // { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/events', icon: MapPin, label: 'Browse events' },
    { to: '/my-applications', icon: FileText, label: 'My applications', badge: pendingApps },
    // { to: '/dashboard/chats', icon: MessageCircle, label: 'Chats', badge: unreadCount },
    { to: '/profile', icon: User, label: 'My profile' },
  ];

  const clientLinks = [
    // { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/create-event', icon: Plus, label: 'Create event' },
    { to: '/my-events', icon: Calendar, label: 'My events', badge: pendingClientApps },
    { to: '/doctors', icon: Users, label: 'Providers' },
    // { to: '/dashboard/chats', icon: MessageCircle, label: 'Chats', badge: unreadCount },
    { to: '/profile', icon: User, label: 'My profile' },
  ];

  const links = currentRole === 'doctor' ? doctorLinks : clientLinks;

  return (
    <aside className="hidden md:block w-64 lg:w-72 bg-card border-r border-border min-h-[calc(100vh-64px)] sticky top-[64px] py-8 z-40">
      <nav className="flex flex-col gap-2 px-4">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 min-h-[48px] font-semibold text-[14px] ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm border border-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Icon className="w-[20px] h-[20px] shrink-0" />
                </div>
                <span>{link.label}</span>
              </div>
              {link.badge > 0 && (
                <span className="bg-destructive text-destructive-foreground text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center justify-center shadow-sm">
                  {link.badge > 99 ? '99+' : link.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;