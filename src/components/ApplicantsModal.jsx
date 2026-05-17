import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle, DialogHeader } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { User, CheckCircle2, XCircle, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';

const PLATFORM_URL = 'https://medsmc.com';

const ApplicantsModal = ({ isOpen, onClose, event, onApplicationStatusChanged, onEventUpdated }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    if (isOpen && event) {
      loadApplicants();

      const sub = supabase.channel(`event_${event.id}_apps`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'doctor_applications',
          filter: `event_id=eq.${event.id}`
        }, () => {
          loadApplicants();
        }).subscribe();

      return () => {
        supabase.removeChannel(sub);
      };
    }
  }, [isOpen, event, currentUser]);

  const loadApplicants = async () => {
    setLoading(true);

    try {
      let query = supabase
        .from('doctor_applications')
        .select(`
          *,
          doctor:users!doctor_id(id, full_name, email, avatar_url, doctor_speciality)
        `)
        .eq('event_id', event.id)
        .neq('status', 'accepted')
        .neq('status', 'rejected')
        .order('created_at', { ascending: false });

      if (event.confirmed_doctor_id) {
        query = query.neq('doctor_id', event.confirmed_doctor_id);
      }

      const { data, error } = await query;

      if (error) {
        toast({ title: 'Error', description: 'Failed to load applicants', variant: 'destructive' });
        throw error;
      }

      setApplicants(data || []);
    } catch (err) {
      console.error('[ApplicantsModal] Error loading applicants:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendApplicantEmail = async (doctorEmail, doctorName, status) => {
    try {
      const subject =
        status === 'accepted'
          ? `Application accepted: ${event?.sport_type || 'Sports Event'}`
          : `Application rejected: ${event?.sport_type || 'Sports Event'}`;

      const html =
        status === 'accepted'
          ? `
            <div style="font-family: Arial, sans-serif;">
              <p>Hi ${doctorName || 'Doctor'},</p>
              <p>Your application for <strong>${event?.sport_type || 'Sports Event'}</strong> has been <strong>accepted</strong>.</p>
              <p><strong>Organizer:</strong> ${currentUser?.full_name || 'Event Organizer'}</p>
              <p><strong>Location:</strong> ${event?.city || ''}${event?.country ? `, ${event.country}` : ''}</p>
              <p><strong>Date:</strong> ${event?.date_from || 'Not specified'}</p>
              <p><strong>Rate:</strong> $${event?.offered_hourly_rate_usd || 0}/hr</p>
              <p style="margin-top: 16px;"><a href="${PLATFORM_URL}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 700;">Open MEDSMC</a></p>
              <p style="font-size: 12px; color: #64748b;">Platform link: <a href="${PLATFORM_URL}" style="color: #2563eb;">${PLATFORM_URL}</a></p>
            </div>
          `
          : `
            <div style="font-family: Arial, sans-serif;">
              <p>Hi ${doctorName || 'Doctor'},</p>
              <p>Your application for <strong>${event?.sport_type || 'Sports Event'}</strong> has been <strong>rejected</strong>.</p>
              <p><strong>Organizer:</strong> ${currentUser?.full_name || 'Event Organizer'}</p>
              <p style="margin-top: 16px;"><a href="${PLATFORM_URL}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 700;">Open MEDSMC</a></p>
              <p style="font-size: 12px; color: #64748b;">Platform link: <a href="${PLATFORM_URL}" style="color: #2563eb;">${PLATFORM_URL}</a></p>
            </div>
          `;

      const plainText =
        status === 'accepted'
          ? `Hi ${doctorName || 'Doctor'}, your application for ${event?.sport_type || 'Sports Event'} has been accepted by ${currentUser?.full_name || 'Event Organizer'}.\n\nOpen the platform: ${PLATFORM_URL}`
          : `Hi ${doctorName || 'Doctor'}, your application for ${event?.sport_type || 'Sports Event'} has been rejected by ${currentUser?.full_name || 'Event Organizer'}.\n\nOpen the platform: ${PLATFORM_URL}`;

      const { data, error } = await supabase.functions.invoke('send-email-supabase', {
        body: {
          to: doctorEmail,
          subject,
          html,
          body: plainText,
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      return { success: true, data };
    } catch (err) {
      console.error('Failed to send email:', err);
      return { success: false, error: err };
    }
  };

  const handleAccept = async (applicationId, doctorId, doctorEmail, doctorName) => {
    try {
      setActionLoading(applicationId);

      const { error: appError } = await supabase
        .from('doctor_applications')
        .update({ status: 'accepted' })
        .eq('id', applicationId);

      if (appError) {
        throw new Error(`Failed to update application: ${appError.message}`);
      }

      const { error: rejectOthersError } = await supabase
        .from('doctor_applications')
        .update({ status: 'rejected' })
        .eq('event_id', event.id)
        .neq('doctor_id', doctorId)
        .neq('status', 'accepted')
        .neq('status', 'rejected');

      if (rejectOthersError) {
        throw new Error(`Failed to reject other applicants: ${rejectOthersError.message}`);
      }

      const { error: eventError } = await supabase
        .from('events')
        .update({
          status: 'doctor_selected',
          confirmed_doctor_id: doctorId
        })
        .eq('id', event.id);

      if (eventError) {
        throw new Error(`Failed to update event: ${eventError.message}`);
      }

      setApplicants(prev => prev.filter(app => app.id !== applicationId));

      const emailResult = await sendApplicantEmail(doctorEmail, doctorName, 'accepted');

      if (emailResult.success) {
        toast({
          title: 'Success',
          description: 'Application accepted and email sent to doctor!',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Partially Successful',
          description: 'Application accepted, but email notification failed to send.',
          variant: 'default'
        });
      }

      if (typeof onApplicationStatusChanged === 'function') {
        onApplicationStatusChanged();
      }
      if (typeof onEventUpdated === 'function') {
        onEventUpdated();
      }

      onClose();
    } catch (err) {
      console.error('[ApplicantsModal] Accept Error:', err);
      toast({
        title: 'Error',
        description: err.message || 'Failed to accept application',
        variant: 'destructive'
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (applicationId, doctorId, doctorEmail, doctorName) => {
    try {
      setActionLoading(applicationId);

      const { error } = await supabase
        .from('doctor_applications')
        .update({ status: 'rejected' })
        .eq('id', applicationId);

      if (error) {
        throw error;
      }

      setApplicants(prev => prev.filter(app => app.id !== applicationId));

      const emailResult = await sendApplicantEmail(doctorEmail, doctorName, 'rejected');

      if (emailResult.success) {
        toast({
          title: 'Success',
          description: 'Application rejected and email sent to doctor.',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Partially Successful',
          description: 'Application rejected, but email notification failed to send.',
          variant: 'default'
        });
      }

      if (typeof onApplicationStatusChanged === 'function') {
        onApplicationStatusChanged();
      }
      if (typeof onEventUpdated === 'function') {
        onEventUpdated();
      }
    } catch (err) {
      console.error('[ApplicantsModal] Reject Error:', err);
      toast({ title: 'Error', description: err.message || 'Failed to reject application', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  if (!event) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] md:max-w-2xl bg-white text-gray-900 rounded-xl max-h-[85vh] overflow-y-auto px-4 py-6 md:px-6 md:py-8">
        <DialogHeader>
          <DialogTitle className="text-base md:text-xl font-bold break-words">
            Applicants for {event.sport_type || 'Event'}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8 text-gray-500">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm">Loading applicants...</p>
          </div>
        ) : applicants.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-xl border border-gray-200 mt-4">
            <div className="mb-3">
              <User className="w-12 h-12 mx-auto text-gray-300" />
            </div>
            <p className="font-semibold text-sm md:text-base">No pending applicants</p>
            <p className="text-xs md:text-sm mt-2 text-gray-400">All applications have been processed</p>
          </div>
        ) : (
          <div className="space-y-4 mt-4">
            {applicants.map((app) => {
              const doctor = app.doctor;
              const isActionLoading = actionLoading === app.id;

              return (
                <div key={app.id} className="p-3 md:p-4 border border-gray-200 rounded-xl flex flex-col gap-3 md:gap-4 bg-white shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex-1">
                    <div className="flex items-center flex-wrap gap-2 mb-2">
                      <h4 className="font-bold text-sm md:text-lg text-gray-900 break-words">
                        {doctor?.full_name || 'Unknown Doctor'}
                      </h4>
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">
                        PENDING
                      </Badge>
                    </div>

                    <div className="text-xs md:text-sm text-gray-600 mb-2 font-medium break-words">
                      <span className="text-gray-500">Specialty:</span> <span className="text-gray-900">{doctor?.doctor_speciality || 'Not specified'}</span>
                    </div>

                    <div className="text-xs text-gray-500 flex flex-wrap items-center gap-2 mb-2">
                      <span>Applied: {new Date(app.created_at).toLocaleDateString()}</span>
                      {app.proposed_hourly_rate_usd && (
                        <span className="font-semibold text-gray-700">Rate: ${app.proposed_hourly_rate_usd}/hr</span>
                      )}
                    </div>

                    {doctor?.email && (
                      <div className="text-xs text-gray-500 flex items-center gap-1 mb-2 break-all">
                        <Mail className="w-3 h-3 flex-shrink-0" />
                        <span>{doctor.email}</span>
                      </div>
                    )}

                    {app.message && (
                      <div className="mt-3 text-xs md:text-sm bg-gray-50 p-3 rounded-lg border border-gray-200 text-gray-700 italic break-words">
                        "{app.message}"
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col md:flex-row gap-2 w-full items-stretch md:items-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/doctor-profile/${doctor?.id}`)}
                      className="text-gray-700 flex-1 md:flex-none h-10 text-xs md:text-sm"
                    >
                      <User className="w-3 h-3 md:w-4 md:h-4 mr-1.5" /> Profile
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => handleAccept(app.id, doctor?.id, doctor?.email, doctor?.full_name)}
                      disabled={isActionLoading}
                      className="bg-green-600 text-white hover:bg-green-700 shadow-sm flex-1 md:flex-none h-10 text-xs md:text-sm"
                    >
                      <CheckCircle2 className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                      {isActionLoading ? 'Saving...' : 'Accept'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReject(app.id, doctor?.id, doctor?.email, doctor?.full_name)}
                      disabled={isActionLoading}
                      className="text-red-600 border-red-200 hover:bg-red-50 flex-1 md:flex-none h-10 text-xs md:text-sm"
                    >
                      <XCircle className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                      {isActionLoading ? 'Saving...' : 'Reject'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ApplicantsModal;