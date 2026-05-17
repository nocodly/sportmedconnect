import { supabase, verifySupabaseConnection } from '@/lib/supabaseClient';

const PLATFORM_URL = 'https://medsmc.com';
const PLATFORM_LINK_HTML = `
  <div style="margin-top: 24px;">
    <a
      href="${PLATFORM_URL}"
      style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 700;"
    >
      Open SportMedConnect
    </a>
    <p style="margin-top: 12px; font-size: 12px; color: #64748b;">Platform link: <a href="${PLATFORM_URL}" style="color: #2563eb;">${PLATFORM_URL}</a></p>
  </div>
`;
const PLATFORM_LINK_TEXT = `\n\nOpen the platform: ${PLATFORM_URL}`;

export const validateEmailAddress = (email) => {
  if (!email) return false;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

const ensureDatabaseConnection = async () => {
  const isConnected = await verifySupabaseConnection(3);
  if (!isConnected) {
    throw new Error("Database connection unavailable. Cannot proceed with email operations.");
  }
  return true;
};

export const sendEmailViaEdgeFunction = async (to, subject, body, html, type = 'generic', data = {}) => {
  console.group(`[EmailService] Sending Email: ${type}`);
  
  if (!validateEmailAddress(to)) {
    const errorMsg = `Invalid recipient email address: ${to}`;
    console.error(`[EmailService] ${errorMsg}`);
    console.groupEnd();
    return { success: false, error: errorMsg };
  }
  
  let logId = null;
  const payload = { to, subject, body, html, type, data };

  try {
    // 1. Pre-flight connection check
    await ensureDatabaseConnection();

    // 2. Create a log entry first
    const logEntry = {
      recipient_email: to,
      email_type: type,
      subject: subject,
      body: html || body,
      edge_function_called: 'send-email-supabase',
      request_body: payload,
      response_status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const { data: logData, error: logError } = await supabase
      .from('email_send_logs')
      .insert([logEntry])
      .select('id')
      .single();
      
    if (logData) {
      logId = logData.id;
    } else if (logError) {
      console.warn("[EmailService] Could not write initial email log:", logError);
    }

    // 3. Invoke the edge function
    console.log("[EmailService] Invoking Supabase edge function 'send-email-supabase'...");
    console.log("[EmailService] Payload:", { to, subject, type });
    
    const { data: responseData, error: invokeError } = await supabase.functions.invoke("send-email-supabase", {
      body: payload,
    });

    // 4. Comprehensive error handling
    let isSuccess = false;
    let errorMessage = null;

    if (invokeError) {
      // Network or invocation error
      console.error("[EmailService] Invocation error:", invokeError);
      errorMessage = invokeError.message || JSON.stringify(invokeError);
    } else if (responseData?.success === false) {
      // Edge function returned error
      console.error("[EmailService] Edge function returned error:", responseData.error);
      errorMessage = responseData.error || "Unknown error from edge function";
    } else if (responseData?.success === true) {
      // Success
      isSuccess = true;
      console.log("[EmailService] Email sent successfully!");
      console.log("[EmailService] Message ID:", responseData?.messageId || responseData?.data?.id);
    } else {
      // Unexpected response format
      console.warn("[EmailService] Unexpected response format:", responseData);
      errorMessage = "Unexpected response format from email service";
    }

    // 5. Update the log with the result
    if (logId) {
      try {
        await ensureDatabaseConnection();
        await supabase.from('email_send_logs').update({
          response_status: isSuccess ? 'sent' : 'failed',
          error_message: errorMessage,
          updated_at: new Date().toISOString()
        }).eq('id', logId);
      } catch (updateError) {
        console.warn("[EmailService] Failed to update log:", updateError);
      }
    }

    console.groupEnd();

    if (!isSuccess) {
      return { 
        success: false, 
        error: errorMessage || "Failed to send email"
      };
    }

    return { 
      success: true, 
      message: "Email sent successfully", 
      messageId: responseData?.messageId || responseData?.data?.id,
      data: responseData?.data 
    };

  } catch (error) {
    console.error("[EmailService] Unexpected error in sendEmailViaEdgeFunction:", error);
    console.error("[EmailService] Error details:", {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    // Update log with error
    if (logId) {
      try {
        await supabase.from('email_send_logs').update({
          response_status: 'failed',
          error_message: error.message || String(error),
          updated_at: new Date().toISOString()
        }).eq('id', logId);
      } catch (updateError) {
        console.error("[EmailService] Failed to update error log:", updateError);
      }
    }
    
    console.groupEnd();
    return { 
      success: false, 
      error: error.message || "An unexpected error occurred while sending email"
    };
  }
};

export const testResendEmail = async (recipientEmail) => {
  const subject = `SportMedConnect Test Email - ${new Date().toISOString()}`;
  const body = `This is a test email from SportMedConnect. If you received this, Resend is working correctly.${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-bottom: 16px;">SportMedConnect Email System Test</h2>
      <p style="color: #334155; line-height: 1.6;">This is a test email from SportMedConnect.</p>
      <p style="color: #334155; line-height: 1.6;">If you received this, the Resend integration via Supabase Edge Functions is working correctly.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
        Timestamp: ${new Date().toISOString()}
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(recipientEmail, subject, body, html, 'test_email');
  
  if (!result.success) {
    console.error("[testResendEmail] Test email failed:", result.error);
  }
  
  return result;
};

export const sendWelcomeEmail = async (email, fullName, role) => {
  const subject = `Welcome to SportMedConnect, ${fullName || 'User'}!`;
  const body = `Welcome to SportMedConnect, ${fullName || 'User'}!${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Welcome to SportMedConnect!</h2>
      <p>Hi ${fullName || 'there'},</p>
      <p>Thank you for joining MEDSMC as a ${role || 'member'}. We're excited to have you on board!</p>
      <p>Get started by completing your profile and exploring available opportunities.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="font-size: 12px; color: #94a3b8;">SportMedConnect</p>
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(email, subject, body, html, 'welcome', { fullName, role });
  
  if (!result.success) {
    console.error("[sendWelcomeEmail] Failed to send welcome email:", result.error);
  }
  
  return result;
};

export const sendApplicationSubmittedEmail = async (doctorEmail, doctorName, eventTitle, eventDate) => {
  const subject = `Your application for ${eventTitle} has been submitted`;
  const body = `Hi ${doctorName},\n\nYour application for ${eventTitle} on ${eventDate} has been successfully submitted.${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Application Submitted Successfully</h2>
      <p>Hi ${doctorName},</p>
      <p>Your application for <strong>${eventTitle}</strong> on ${eventDate} has been successfully submitted.</p>
      <p>The event organizer will review your application and contact you if you're selected.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="font-size: 12px; color: #94a3b8;">SportMedConnect</p>
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(doctorEmail, subject, body, html, 'application_submitted');
  
  if (!result.success) {
    console.error("[sendApplicationSubmittedEmail] Failed to send application email:", result.error);
  }
  
  return result;
};

export const sendChatNotificationEmail = async (recipientEmail, recipientName, senderName, eventName, messagePreview) => {
  const subject = `New Message from ${senderName} regarding ${eventName}`;
  const body = `Hi ${recipientName},\n\nYou have a new message from ${senderName}:\n\n"${messagePreview}"\n\nPlease log in to reply.${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">New Message</h2>
      <p>Hi ${recipientName},</p>
      <p>You have a new message from <strong>${senderName}</strong> regarding <strong>${eventName}</strong>:</p>
      <blockquote style="border-left: 4px solid #0ea5e9; padding-left: 16px; color: #475569; font-style: italic; background-color: #f1f5f9; padding: 12px; border-radius: 4px; margin: 16px 0;">
        ${messagePreview}
      </blockquote>
      <p>Please log in to your dashboard to view the full conversation and reply.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="font-size: 12px; color: #94a3b8;">SportMedConnect</p>
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(recipientEmail, subject, body, html, 'chat_notification');
  
  if (!result.success) {
    console.error("[sendChatNotificationEmail] Failed to send chat notification:", result.error);
  }
  
  return result;
};

export const sendApplicationNotificationEmail = async (recipientEmail, recipientName, doctorName, eventTitle, eventDate, proposedRate) => {
  const subject = `New Application: ${doctorName} applied for ${eventTitle}`;
  const body = `Hi ${recipientName},\n\n${doctorName} has applied for your event ${eventTitle} on ${eventDate}.\nProposed Rate: $${proposedRate}/hr\n\nPlease log in to review the application.${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">New Application Received</h2>
      <p>Hi ${recipientName},</p>
      <p><strong>${doctorName}</strong> has just applied for your event <strong>${eventTitle}</strong> scheduled for ${eventDate}.</p>
      <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 0;"><strong>Proposed Rate:</strong> $${proposedRate}/hr</p>
      </div>
      <p>Please log in to your dashboard to review this application.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="font-size: 12px; color: #94a3b8;">SportMedConnect</p>
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(recipientEmail, subject, body, html, 'application_received');
  
  if (!result.success) {
    console.error("[sendApplicationNotificationEmail] Failed to send application notification:", result.error);
  }
  
  return result;
};

export const sendReviewNotificationEmail = async (recipientEmail, recipientName, reviewerName, rating, reviewText) => {
  const subject = `You received a new ${rating}-star review from ${reviewerName}`;
  const body = `Hi ${recipientName},\n\n${reviewerName} has left you a ${rating}-star review:\n\n"${reviewText}"\n\nLog in to view your profile.${PLATFORM_LINK_TEXT}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">New Review Received</h2>
      <p>Hi ${recipientName},</p>
      <p><strong>${reviewerName}</strong> has left you a <strong>${rating}-star</strong> review:</p>
      <blockquote style="border-left: 4px solid #eab308; padding-left: 16px; color: #475569; font-style: italic; background-color: #fefce8; padding: 12px; border-radius: 4px; margin: 16px 0;">
        ${reviewText}
      </blockquote>
      <p>Log in to view your profile and see all your reviews.</p>
      ${PLATFORM_LINK_HTML}
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="font-size: 12px; color: #94a3b8;">SportMedConnect</p>
      </div>
    </div>
  `;
  
  const result = await sendEmailViaEdgeFunction(recipientEmail, subject, body, html, 'review_notification');
  
  if (!result.success) {
    console.error("[sendReviewNotificationEmail] Failed to send review notification:", result.error);
  }
  
  return result;
};

export const sendEmail = async (to, subject, body, html, type, userId = null, data = {}) => {
  const result = await sendEmailViaEdgeFunction(to, subject, body, html, type, data);
  
  if (!result.success) {
    console.error("[sendEmail] Failed to send email:", result.error);
  }
  
  return result;
};