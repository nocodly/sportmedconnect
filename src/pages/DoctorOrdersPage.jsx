import React, { useContext } from 'react';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { getEvents } from '@/utils/storageUtils';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { LanguageContext } from '@/contexts/LanguageContext';
import { Calendar, MapPin, Clock, DollarSign, Activity, CheckCircle2 } from 'lucide-react';

const DoctorOrdersPage = () => {
  const { t } = useContext(LanguageContext);
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const allEvents = getEvents();
  const myEvents = allEvents.filter(e => e.confirmed_doctor === currentUser.id);

  const upcomingEvents = myEvents.filter(e => e.status === 'confirmed');
  const pastEvents = myEvents.filter(e => e.status === 'completed' || e.status === 'cancelled');

  const handleAction = (label) => {
    toast({
      title: "🚧 Feature in progress",
      description: `${label} functionality is coming in the next update!`,
    });
  };

  const EventCardMinimal = ({ event, isPast }) => (
    <div className={`bg-white border border-slate-200 rounded-3xl p-8 shadow-sm relative overflow-hidden group ${isPast ? 'opacity-70' : ''}`}>
      <div className="flex flex-col md:flex-row justify-between gap-6">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-4">
            <h3 className="font-black text-2xl text-slate-900">{event.sportType || event.sport}</h3>
            {event.status === 'confirmed' && <div className="bg-emerald-50 text-emerald-600 text-[10px] font-black px-3 py-1 rounded-full border border-emerald-100 uppercase">Confirmed</div>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[15px] font-semibold text-slate-600">
            <div className="flex items-center gap-3"><MapPin className="w-5 h-5 text-slate-300"/> {event.city}</div>
            <div className="flex items-center gap-3"><Calendar className="w-5 h-5 text-slate-300"/> {new Date(event.eventDate || event.start_datetime).toLocaleDateString()}</div>
            <div className="flex items-center gap-3"><Clock className="w-5 h-5 text-slate-300"/> {event.eventTime || event.startTime}</div>
            <div className="flex items-center gap-3 text-emerald-600 font-black"><DollarSign className="w-5 h-5 text-emerald-400"/> ${event.salaryAmount || event.offered_hourly_rate_usd} compensation</div>
          </div>
        </div>
        {!isPast && (
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 justify-center min-w-[180px]">
            <Button onClick={() => handleAction('Arrived')} className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl">I've Arrived</Button>
            <Button variant="outline" onClick={() => handleAction('Complete')} className="border-slate-200 text-slate-700 font-black h-12 rounded-xl hover:bg-slate-50">Complete Session</Button>
          </div>
        )}
      </div>
      <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Organizer</span>
          <span className="text-slate-900 font-bold">{event.organizerName || event.client_name}</span>
        </div>
        {isPast && (
          <div className="flex items-center gap-2 text-slate-400 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4" /> COMPLETED
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>My assignments · SportMedConnect</title>
      </Helmet>

      <div className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-12 pb-24">
          
          <section className="space-y-8">
            <div>
              <h2 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><Activity className="text-blue-600" /></div> 
                Upcoming Assignments
              </h2>
              <p className="text-slate-600 font-medium mt-1">Confirmed events you are scheduled to attend.</p>
            </div>
            
            {upcomingEvents.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-16 text-center">
                <p className="text-xl text-slate-400 font-bold italic">No upcoming events scheduled.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {upcomingEvents.map(event => <EventCardMinimal key={event.id} event={event} isPast={false} />)}
              </div>
            )}
          </section>

          <section className="space-y-8">
            <h2 className="text-2xl font-black text-slate-900 border-b border-slate-100 pb-4 px-2">History</h2>
            {pastEvents.length === 0 ? (
              <div className="text-slate-400 font-bold py-10 px-6 italic">No past assignments found.</div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {pastEvents.map(event => <EventCardMinimal key={event.id} event={event} isPast={true} />)}
              </div>
            )}
          </section>

        </div>
      </div>
    </>
  );
};

export default DoctorOrdersPage;