import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, DollarSign, RefreshCw, Clock, FileText, AlertCircle, User, Mail, Phone, MessageSquare, CheckCircle2, XCircle } from 'lucide-react';
import { sendAcceptanceEmail, sendRejectionEmail } from '@/services/jobOfferService';

const normalizeApplicationStatus = (status, event, currentUserId) => {
  if (event?.confirmed_doctor_id && event.confirmed_doctor_id === currentUserId) {
    return 'accepted';
  }

  if (status === 'accepted' || status === 'rejected') {
    return status;
  }

  return 'pending';
};

const normalizeOfferStatus = (status) => {
  if (status === 'accepted') return 'accepted';
  if (status === 'rejected' || status === 'declined') return 'rejected';
  return 'pending';
};

const MyApplicationsPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  useEffect(() => {
    if (currentUser) {
      fetchApplications();
      
      const channel = supabase
        .channel('doctor_applications_changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'doctor_applications',
            filter: `doctor_id=eq.${currentUser.id}`
          },
          () => {
            fetchApplications();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'job_offers',
            filter: `doctor_id=eq.${currentUser.id}`
          },
          () => {
            fetchApplications();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [currentUser]);

  const fetchApplications = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setErrorState(false);
    
    try {
      const [
        { data: applicationsData, error: applicationsError },
        { data: jobOffersData, error: jobOffersError },
      ] = await Promise.all([
        supabase
          .from('doctor_applications')
          .select(`
            id,
            status,
            proposed_hourly_rate_usd,
            message,
            created_at,
            event_id,
            events (
              id,
              sport_type,
              description,
              city,
              location_name,
              event_date,
              event_time,
              date_from,
              creator_id,
              confirmed_doctor_id
            )
          `)
          .eq('doctor_id', currentUser.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('job_offers')
          .select(`
            id,
            status,
            message,
            created_at,
            event_id,
            events (
              id,
              sport_type,
              description,
              city,
              location_name,
              event_date,
              event_time,
              date_from,
              creator_id,
              offered_hourly_rate_usd
            ),
            organizer:users!organizer_id(
              id,
              full_name,
              email,
              phone
            )
          `)
          .eq('doctor_id', currentUser.id)
          .order('created_at', { ascending: false }),
      ]);

      if (applicationsError) {
        console.error('[MyApplicationsPage] Applications query error:', applicationsError);
        throw applicationsError;
      }

      if (jobOffersError) {
        console.error('[MyApplicationsPage] Job offers query error:', jobOffersError);
        throw jobOffersError;
      }

      const formattedApps = (applicationsData || []).map(app => ({
        ...app,
        kind: 'application',
        event: Array.isArray(app.events) ? app.events[0] : app.events
      }));

      formattedApps.forEach((app) => {
        app.status = normalizeApplicationStatus(app.status, app.event, currentUser.id);
      });

      const formattedOffers = (jobOffersData || []).map((offer) => ({
        id: `offer-${offer.id}`,
        sourceId: offer.id,
        kind: 'offer',
        status: normalizeOfferStatus(offer.status),
        proposed_hourly_rate_usd: Array.isArray(offer.events) ? offer.events[0]?.offered_hourly_rate_usd : offer.events?.offered_hourly_rate_usd,
        message: offer.message,
        created_at: offer.created_at,
        event_id: offer.event_id,
        event: Array.isArray(offer.events) ? offer.events[0] : offer.events,
        organizer: Array.isArray(offer.organizer) ? offer.organizer[0] : offer.organizer,
      }));

      // Fetch organizer details for accepted applications
      const acceptedApps = formattedApps.filter(app => app.status === 'accepted' && app.event?.creator_id);
      
      if (acceptedApps.length > 0) {
        const creatorIds = [...new Set(acceptedApps.map(app => app.event.creator_id))];
        const { data: usersData, error: usersError } = await supabase
          .from('users')
          .select('id, full_name, email, phone')
          .in('id', creatorIds);

        if (!usersError && usersData) {
          const userMap = usersData.reduce((acc, user) => {
            acc[user.id] = user;
            return acc;
          }, {});

          formattedApps.forEach(app => {
            if (app.status === 'accepted' && app.event?.creator_id) {
              app.organizer = userMap[app.event.creator_id];
            }
          });
        }
      }

      const combinedItems = [...formattedOffers, ...formattedApps]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setApplications(combinedItems);
    } catch (err) {
      console.error('[MyApplicationsPage] Fetch error:', err);
      setErrorState(true);
      toast({ 
        title: 'Error', 
        description: 'Failed to load applications. Please try again.', 
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleContactOrganizer = (e, app) => {
    e.stopPropagation();
    if (!app.organizer?.phone) {
      toast({ 
        title: 'Error', 
        description: 'Organizer phone number is missing.', 
        variant: 'destructive' 
      });
      return;
    }
    
    try {
      const organizerName = app.organizer.full_name || 'Organizer';
      const sportType = app.event?.sport_type || 'Sports Event';

      const phone = String(app.organizer.phone).replace(/[^\d]/g, '');
      const message = encodeURIComponent(
        `Hi ${organizerName}, I accepted your offer for ${sportType} and would like to discuss the details.`
      );

      window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error('[MyApplicationsPage] WhatsApp error:', err);
      toast({ 
        title: 'Error', 
        description: 'Could not open WhatsApp.', 
        variant: 'destructive' 
      });
    }
  };

  const updateOfferInState = (offerId, nextStatus) => {
    setApplications((prev) =>
      prev.map((item) =>
        item.kind === 'offer' && item.sourceId === offerId
          ? { ...item, status: nextStatus }
          : item
      )
    );
  };

  const handleOfferAction = async (e, app, nextStatus) => {
    e.stopPropagation();

    if (!app?.sourceId) return;

    setActionLoadingId(app.id);

    try {
      const { error } = await supabase
        .from('job_offers')
        .update({ status: nextStatus })
        .eq('id', app.sourceId);

      if (error) {
        throw error;
      }

      updateOfferInState(app.sourceId, nextStatus);

      if (nextStatus === 'accepted') {
        if (!app.organizer?.email) {
          console.warn('[MyApplicationsPage] Organizer email missing for accepted offer:', app);
        }

        if (app.organizer?.email) {
          try {
            await sendAcceptanceEmail(
              app.organizer.email,
              app.organizer.full_name || 'Organizer',
              currentUser?.full_name || 'Doctor',
              app.event?.sport_type || 'Sports Event'
            );
          } catch (emailError) {
            console.error('[MyApplicationsPage] Failed to send acceptance email:', emailError);
          }
        }

        setActiveTab('accepted');
        toast({
          title: 'Offer accepted',
          description: 'The offer was moved to Accepted.',
        });
      } else {
        if (app.organizer?.email) {
          try {
            await sendRejectionEmail(
              app.organizer.email,
              app.organizer.full_name || 'Organizer',
              currentUser?.full_name || 'Doctor',
              app.event?.sport_type || 'Sports Event'
            );
          } catch (emailError) {
            console.error('[MyApplicationsPage] Failed to send rejection email:', emailError);
          }
        }

        toast({
          title: 'Offer declined',
          description: 'The offer was moved to Rejected.',
        });
      }
    } catch (err) {
      console.error('[MyApplicationsPage] Offer action error:', err);
      toast({
        title: 'Error',
        description: 'Failed to update the job offer. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusBadgeClasses = (status) => {
    const normalizedStatus = (status || 'pending').toLowerCase();
    
    switch (normalizedStatus) {
      case 'accepted':
        return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border border-red-200';
      case 'pending':
      default:
        return 'bg-amber-100 text-amber-800 border border-amber-200';
    }
  };

  const getStatusText = (status) => {
    return (status || 'pending').toUpperCase();
  };

  const ApplicationList = ({ items }) => {
    if (items.length === 0) {
      return (
        <div className="text-center py-12 px-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-1">No events found</h3>
          <p className="text-slate-500 max-w-sm mb-6 text-center text-sm leading-relaxed">
            You have no events in this section yet, or nothing matches the selected filter.
          </p>
          <Button onClick={() => navigate('/events')} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-1.5 h-auto text-sm rounded-lg shadow-sm">
            Browse Events
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {items.map(app => (
          <div 
            key={app.id} 
            className={`bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group ${
              app.status === 'accepted' ? 'border-emerald-200 hover:border-emerald-300' : 'border-slate-200 hover:border-blue-200'
            }`}
            onClick={() => navigate(`/event/${app.event_id}`)}
          >
            {app.kind === 'offer' && app.status === 'pending' && (
              <div className="mb-4 bg-blue-50 border border-blue-100 rounded-lg p-3 flex items-start gap-2 shadow-sm">
                <span className="text-blue-800 font-semibold text-sm">You received a job offer for this event. Open details to review it.</span>
              </div>
            )}

            {/* Accepted Banner */}
            {app.status === 'accepted' && (
              <div className="mb-4 bg-emerald-50 border border-emerald-100 rounded-lg p-3 flex items-start gap-2 shadow-sm">
                <span className="text-emerald-800 font-semibold text-sm">Congratulations! You&apos;ve been selected. Contact the organizer to discuss the details.</span>
              </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                    {app.event?.sport_type || 'Sports Event'}
                  </h3>
                  {app.kind === 'offer' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 shadow-sm bg-blue-100 text-blue-800">
                      Job Offer
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 shadow-sm ${getStatusBadgeClasses(app.status)}`}>
                    {getStatusText(app.status)}
                  </span>
                </div>
                <p className="text-slate-500 text-xs line-clamp-1 leading-relaxed">
                  {app.event?.description || 'No description provided for this event.'}
                </p>
              </div>
              <div className="text-right shrink-0 flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto bg-slate-50 md:bg-transparent p-2 md:p-0 rounded-lg md:rounded-none">
                <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">{app.kind === 'offer' ? 'Received on' : 'Applied on'}</span>
                <span className="text-xs font-semibold text-slate-700 md:mt-0.5">
                  {new Date(app.created_at).toLocaleDateString(undefined, { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs mb-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
              <div className="flex items-center gap-2 text-slate-700 font-medium">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-blue-600"/> 
                </div>
                <span className="truncate">{app.event?.event_date || app.event?.date_from || 'TBA'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 font-medium">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5 text-blue-600"/> 
                </div>
                <span className="truncate">{app.event?.event_time || 'TBA'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 font-medium">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-blue-600"/> 
                </div>
                <span className="truncate">{app.event?.city || app.event?.location_name || 'TBA'}</span>
              </div>
              <div className="flex items-center gap-2 font-bold text-emerald-700">
                <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600"/> 
                </div>
                <span>{app.proposed_hourly_rate_usd ? `${app.proposed_hourly_rate_usd}/hr` : 'Negotiable'}</span>
              </div>
            </div>

            {app.message && (
              <div className="bg-blue-50/70 p-3 rounded-lg text-xs text-slate-700 mb-3 border border-blue-100 relative">
                <span className="font-bold text-blue-800 text-[9px] uppercase tracking-wider block mb-1 opacity-80">Your Message</span>
                <p className="italic text-slate-700 leading-relaxed line-clamp-1">"{app.message}"</p>
              </div>
            )}

            {/* Organizer Details Section */}
            {app.status === 'accepted' && app.organizer && (
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 mb-3">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Organizer</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">{app.organizer.full_name || 'Name not provided'}</span>
                  </div>
                  {app.organizer.email && (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="break-all">{app.organizer.email}</span>
                    </div>
                  )}
                  {app.organizer.phone && (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <a 
                        href={`tel:${app.organizer.phone}`} 
                        className="hover:text-blue-600 hover:underline transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {app.organizer.phone}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100" onClick={e => e.stopPropagation()}>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate(`/event/${app.event_id}`)}
                className="bg-white hover:bg-slate-50 font-semibold text-slate-700 border-slate-200 rounded-lg px-4 h-8 text-xs"
              >
                View Details
              </Button>
              
              {/* Contact Organizer Button */}
              {app.status === 'accepted' && (
                <Button 
                  size="sm" 
                  onClick={(e) => handleContactOrganizer(e, app)}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg px-4 h-8 text-xs shadow-sm"
                >
                  <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
                  Write on WhatsApp
                </Button>
              )}

              {app.kind === 'offer' && app.status === 'pending' && (
                <>
                  <Button
                    size="sm"
                    onClick={(e) => handleOfferAction(e, app, 'accepted')}
                    disabled={actionLoadingId === app.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-4 h-8 text-xs shadow-sm"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    {actionLoadingId === app.id ? 'Saving...' : 'Yes, I agree'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => handleOfferAction(e, app, 'rejected')}
                    disabled={actionLoadingId === app.id}
                    className="border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-lg px-4 h-8 text-xs"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1.5" />
                    Decline
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <Helmet>
        <title>My events · SportMedConnect</title>
        <meta name="description" content="View and manage your event applications" />
      </Helmet>
      
      <div className="min-h-screen bg-slate-50/50 p-4 md:p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">My Events</h1>
              <p className="text-slate-500 mt-1 text-sm">Track and manage your event applications and direct job offers.</p>
            </div>
            <Button 
              variant="outline" 
              onClick={fetchApplications} 
              disabled={loading}
              className="bg-white shadow-sm hover:bg-slate-50 border-slate-200 text-slate-700 font-medium rounded-lg h-9 w-full sm:w-auto text-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin text-blue-600' : 'text-slate-500'}`} /> 
              {loading ? 'Refreshing...' : 'Refresh List'}
            </Button>
          </div>
          
          {errorState ? (
            <div className="text-center py-12 bg-white rounded-xl border border-red-100 shadow-sm">
              <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">Something went wrong</h3>
              <p className="text-red-600 mb-4 font-medium text-sm">We failed to load your events.</p>
              <Button onClick={fetchApplications} variant="outline" className="border-red-200 text-red-700 hover:bg-red-50 font-medium rounded-lg px-5 h-9 text-sm">
                Try Again
              </Button>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div className="bg-white border border-slate-200 rounded-xl p-4 h-[180px] animate-pulse flex flex-col justify-between shadow-sm" key={i}>
                  <div className="flex justify-between w-full">
                    <div className="w-1/4 h-6 bg-slate-200 rounded"></div>
                    <div className="w-16 h-5 bg-slate-200 rounded-full"></div>
                  </div>
                  <div className="w-1/3 h-3 bg-slate-100 rounded mt-2"></div>
                  <div className="w-full h-12 bg-slate-100 rounded-lg mt-3"></div>
                  <div className="w-full flex justify-between mt-3 pt-3 border-t border-slate-100">
                    <div className="w-24 h-8 bg-slate-200 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="mb-6 bg-white border border-slate-200 p-0.5 flex w-full md:w-max min-w-full md:min-w-0 rounded-lg shadow-sm gap-0.5 overflow-hidden">
                <TabsTrigger 
                  value="all" 
                  className="flex-1 whitespace-nowrap px-2 py-1 rounded-md text-[11px] sm:text-xs font-medium text-slate-600 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm transition-all"
                >
                  All ({applications.length})
                </TabsTrigger>
                <TabsTrigger 
                  value="pending" 
                  className="flex-1 whitespace-nowrap px-2 py-1 rounded-md text-[11px] sm:text-xs font-medium text-slate-600 data-[state=active]:bg-amber-50 data-[state=active]:text-amber-800 data-[state=active]:shadow-sm transition-all"
                >
                  Pending ({applications.filter(a => a.status === 'pending').length})
                </TabsTrigger>
                <TabsTrigger 
                  value="accepted" 
                  className="flex-1 whitespace-nowrap px-2 py-1 rounded-md text-[11px] sm:text-xs font-medium text-slate-600 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-800 data-[state=active]:shadow-sm transition-all"
                >
                  Accepted ({applications.filter(a => a.status === 'accepted').length})
                </TabsTrigger>
                <TabsTrigger 
                  value="rejected" 
                  className="flex-1 whitespace-nowrap px-2 py-1 rounded-md text-[11px] sm:text-xs font-medium text-slate-600 data-[state=active]:bg-red-50 data-[state=active]:text-red-800 data-[state=active]:shadow-sm transition-all"
                >
                  Rejected ({applications.filter(a => a.status === 'rejected').length})
                </TabsTrigger>
              </TabsList>
              
              <div className="relative">
                <TabsContent value="all" className="mt-0 outline-none focus:ring-0">
                  <ApplicationList items={applications} />
                </TabsContent>
                <TabsContent value="pending" className="mt-0 outline-none focus:ring-0">
                  <ApplicationList items={applications.filter(a => a.status === 'pending')} />
                </TabsContent>
                <TabsContent value="accepted" className="mt-0 outline-none focus:ring-0">
                  <ApplicationList items={applications.filter(a => a.status === 'accepted')} />
                </TabsContent>
                <TabsContent value="rejected" className="mt-0 outline-none focus:ring-0">
                  <ApplicationList items={applications.filter(a => a.status === 'rejected')} />
                </TabsContent>
              </div>
            </Tabs>
          )}
        </div>
      </div>
    </>
  );
};

export default MyApplicationsPage;