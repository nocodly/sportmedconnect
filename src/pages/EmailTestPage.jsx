import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Mail, CheckCircle2, AlertCircle, Loader2, RefreshCw, Send, FileText, Settings, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { 
  sendEmailViaEdgeFunction, 
  validateEmailAddress,
  sendWelcomeEmail,
  sendApplicationSubmittedEmail,
  sendChatNotificationEmail
} from '@/utils/emailService';
import { supabase } from '@/lib/supabaseClient';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

const EmailTestPage = () => {
  const [activeTab, setActiveTab] = useState('custom');
  const [emailLogs, setEmailLogs] = useState([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const { toast } = useToast();

  // Custom Form State
  const [formData, setFormData] = useState({
    to: '',
    subject: 'MEDSMC Test Email',
    body: 'This is a test email sent from the MEDSMC diagnostic tools.',
  });

  const fetchLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('email_send_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
        
      if (error) throw error;
      setEmailLogs(data || []);
    } catch (error) {
      console.error("Error fetching logs:", error);
      toast({ title: 'Log Fetch Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    await processEmailRequest(
      formData.to,
      formData.subject,
      formData.body,
      `<p>${formData.body.replace(/\n/g, '<br/>')}</p>`,
      'custom_test'
    );
  };

  const handlePresetTest = async (type) => {
    if (!formData.to) {
      toast({ title: 'Error', description: 'Please enter a recipient email address in the custom tab first.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    setTestResult(null);
    let result;

    try {
      switch (type) {
        case 'welcome':
          result = await sendWelcomeEmail(formData.to, 'Test Doctor', 'doctor');
          break;
        case 'application':
          result = await sendApplicationSubmittedEmail(formData.to, 'Dr. Smith', 'Annual Marathon', '2026-05-20');
          break;
        case 'chat':
          result = await sendChatNotificationEmail(formData.to, 'Event Organizer', 'Dr. Smith', 'Annual Marathon', 'Are there any specific medical supplies I need to bring?');
          break;
        default:
          throw new Error('Unknown template type');
      }

      handleResult(result, type);
    } catch (err) {
      handleError(err);
    } finally {
      setIsSubmitting(false);
      fetchLogs();
    }
  };

  const processEmailRequest = async (to, subject, body, html, type) => {
    if (!to || !validateEmailAddress(to)) {
      toast({ title: 'Invalid Email', description: 'Please enter a valid email address.', variant: 'destructive' });
      return;
    }

    if (!subject || (!body && !html)) {
      toast({ title: 'Missing Data', description: 'Subject and body are required.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    setTestResult(null);

    try {
      const result = await sendEmailViaEdgeFunction(to, subject, body, html, type);
      handleResult(result, type);
    } catch (err) {
      handleError(err);
    } finally {
      setIsSubmitting(false);
      fetchLogs();
    }
  };

  const handleResult = (result, type) => {
    setTestResult({
      timestamp: new Date().toISOString(),
      type: type,
      ...result
    });

    if (result.success) {
      toast({ title: 'Email Sent', description: 'The email request was successfully processed by the Edge Function.' });
    } else {
      toast({ title: 'Delivery Failed', description: result.error || 'Failed to send email', variant: 'destructive' });
    }
  };

  const handleError = (err) => {
    setTestResult({
      success: false,
      error: err.message,
      timestamp: new Date().toISOString(),
      type: 'error'
    });
    toast({ title: 'Unexpected Error', description: err.message, variant: 'destructive' });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'sent':
      case 'success':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-300">Sent</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300">Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900 dark:text-red-300">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <>
      <Helmet>
        <title>Email Diagnostics - MEDSMC</title>
      </Helmet>
      
      <div className="container max-w-6xl py-10 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-2">
            <Mail className="h-8 w-8 text-blue-600" /> Email Delivery Diagnostics
          </h1>
          <p className="text-muted-foreground">Test, monitor, and debug the Resend email integration via Supabase Edge Functions.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="custom"><FileText className="w-4 h-4 mr-2" /> Send Test</TabsTrigger>
            <TabsTrigger value="logs"><History className="w-4 h-4 mr-2" /> View Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="custom" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Test Forms */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Custom Email Payload</CardTitle>
                    <CardDescription>Send a fully customized test email.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCustomSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="to">Recipient Email</Label>
                        <Input 
                          id="to" 
                          type="email" 
                          placeholder="admin@example.com" 
                          value={formData.to}
                          onChange={(e) => setFormData({...formData, to: e.target.value})}
                          required
                          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="subject">Subject</Label>
                        <Input 
                          id="subject" 
                          type="text" 
                          value={formData.subject}
                          onChange={(e) => setFormData({...formData, subject: e.target.value})}
                          required
                          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="body">Plain Text Body</Label>
                        <Textarea 
                          id="body" 
                          rows={4}
                          value={formData.body}
                          onChange={(e) => setFormData({...formData, body: e.target.value})}
                          required
                          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
                        ) : (
                          <><Send className="w-4 h-4 mr-2" /> Dispatch Email</>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Template Tests</CardTitle>
                    <CardDescription>Test predefined system templates.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground mb-4">
                      These will be sent to the recipient email defined in the form above.
                    </p>
                    <div className="grid gap-3">
                      <Button variant="outline" onClick={() => handlePresetTest('welcome')} disabled={isSubmitting}>
                        Test Welcome Email
                      </Button>
                      <Button variant="outline" onClick={() => handlePresetTest('application')} disabled={isSubmitting}>
                        Test Application Submitted
                      </Button>
                      <Button variant="outline" onClick={() => handlePresetTest('chat')} disabled={isSubmitting}>
                        Test Chat Notification
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Output / Results */}
              <div className="space-y-6">
                <Card className="h-full flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="w-5 h-5" /> Operation Result
                    </CardTitle>
                    <CardDescription>Detailed output from the Edge Function invocation.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {!testResult ? (
                      <div className="h-full min-h-[300px] flex items-center justify-center border-2 border-dashed rounded-md text-muted-foreground p-6 text-center">
                        Submit a test email to view detailed Edge Function responses and Resend API tracking IDs here.
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className={`p-4 rounded-md border flex items-start gap-3 ${testResult.success ? 'bg-green-50/50 border-green-200 dark:bg-green-950/20 dark:border-green-900' : 'bg-red-50/50 border-red-200 dark:bg-red-950/20 dark:border-red-900'}`}>
                          {testResult.success ? (
                            <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-500 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-500 mt-0.5" />
                          )}
                          <div>
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                              {testResult.success ? 'Success' : 'Failed'}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                              {testResult.success ? 'The Edge Function executed and Resend accepted the payload.' : testResult.error}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm">Response Details:</h4>
                          <ScrollArea className="h-[250px] w-full rounded-md border bg-slate-950 p-4">
                            <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">
                              {JSON.stringify(testResult, null, 2)}
                            </pre>
                          </ScrollArea>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

            </div>
          </TabsContent>

          <TabsContent value="logs">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Email Logs</CardTitle>
                  <CardDescription>The last 10 email attempts recorded in the database.</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={fetchLogs} disabled={isLoadingLogs}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                  Refresh Logs
                </Button>
              </CardHeader>
              <CardContent>
                {isLoadingLogs && emailLogs.length === 0 ? (
                  <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                ) : emailLogs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No email logs found.</div>
                ) : (
                  <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Time</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Recipient</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Type</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Error Details</th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {emailLogs.map((log) => (
                          <tr key={log.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                            <td className="p-4 align-middle whitespace-nowrap text-xs text-muted-foreground">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="p-4 align-middle font-medium">{log.recipient_email}</td>
                            <td className="p-4 align-middle">
                              <Badge variant="outline" className="capitalize">{log.email_type.replace('_', ' ')}</Badge>
                            </td>
                            <td className="p-4 align-middle">{getStatusBadge(log.response_status)}</td>
                            <td className="p-4 align-middle text-xs text-red-500 max-w-[200px] truncate" title={log.error_message}>
                              {log.error_message || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
};

export default EmailTestPage;