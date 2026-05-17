import { supabase } from '@/lib/supabaseClient';

const PLATFORM_URL = 'https://medsmc.com';
const platformHtml = `
  <div style="margin-top: 20px;">
    <a
      href="${PLATFORM_URL}"
      style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 700;"
    >
      Open SportMedConnect
    </a>
    <p style="margin-top: 12px; font-size: 12px; color: #64748b;">Platform link: <a href="${PLATFORM_URL}" style="color: #2563eb;">${PLATFORM_URL}</a></p>
  </div>
`;
const platformText = `\n\nOpen the platform: ${PLATFORM_URL}`;

/**
 * Core wrapper for sending emails via Supabase Edge Functions.
 * Incorporates STEP 4, 5, and 9 requirements.
 */
const sendEmailDirect = async (payload) => {
  // STEP 5: Add comprehensive logging
  console.log("Calling send-email-supabase with:", { 
    to: payload.to, 
    subject: payload.subject, 
    type: payload.type,
    body: payload.body 
  });
  
  // Log the Supabase project URL being used
  console.log("Using Supabase Instance URL:", import.meta.env.VITE_SUPABASE_URL || "Fallback URL");

  try {
    // STEP 4: Verify the supabase.functions.invoke() call
    const { data, error } = await supabase.functions.invoke('send-email-supabase', {
      body: payload,
    });

    // STEP 5: Response from Edge Function
    console.log("Response from Edge Function:", { data, error });

    // STEP 4: Add proper error handling with try-catch
    if (error) {
      // Catch and log full error
      console.error("Full error object from Edge Function invocation:", error);
      
      // Handle known Supabase Edge Function execution errors (like CORS or Network)
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        throw new Error('Network or CORS error connecting to Edge Function. Verify function is deployed and CORS headers are set.');
      }
      
      throw new Error(`Edge Function execution failed: ${error.message}`);
    }

    // STEP 9: Check response.data for the actual response
    if (data && data.success === false) {
      console.error("Edge Function returned an application error:", data.error);
      throw new Error(data.error || 'The email server encountered an error.');
    }

    console.log("Email processed successfully by Edge Function.");
    return { success: true, data };
  } catch (err) {
    // STEP 5: Catch and log full error object
    console.error("Full error object:", err);
    throw err;
  }
};

export const sendJobOfferEmail = async (doctorEmail, doctorName, eventName, eventDetails, organizerName, message) => {
  try {
    const payload = {
      to: doctorEmail,
      subject: `New Job Offer: ${eventName}`,
      body: `Hi ${doctorName},\n\nYou have a new job offer from ${organizerName} for ${eventName}.\nDetails: ${eventDetails}\nMessage: ${message || 'None'}\n\nPlease check your dashboard.${platformText}`,
      html: `<div style="font-family: Arial, sans-serif;">
               <h2 style="color: #2563eb;">New Job Offer</h2>
               <p>Hi ${doctorName},</p>
               <p>You have a new job offer from <strong>${organizerName}</strong> for <strong>${eventName}</strong>.</p>
               <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0;">
                 <p><strong>Details:</strong> ${eventDetails}</p>
                 <p><strong>Message:</strong> ${message || 'None'}</p>
               </div>
               <p>Please log in to your dashboard to respond.</p>
               ${platformHtml}
             </div>`,
      type: 'job_offer'
    };
    
    const res = await sendEmailDirect(payload);
    return res;
  } catch (err) {
    console.error(`[jobOfferService] Error sending job offer email:`, err);
    throw err;
  }
};

export const sendAcceptanceEmail = async (organizerEmail, organizerName, doctorName, eventName) => {
  try {
    const payload = {
      to: organizerEmail,
      subject: `Offer Accepted: ${eventName}`,
      body: `Hi ${organizerName},\n\n${doctorName} has accepted your offer for ${eventName}.${platformText}`,
      html: `<div style="font-family: Arial, sans-serif;"><p>Hi ${organizerName},</p><p><strong>${doctorName}</strong> has accepted your offer for <strong>${eventName}</strong>.</p>${platformHtml}</div>`,
      type: 'offer_accepted'
    };

    return await sendEmailDirect(payload);
  } catch (err) {
    console.error(`[jobOfferService] Error sending acceptance email:`, err);
    throw err;
  }
};

export const sendRejectionEmail = async (organizerEmail, organizerName, doctorName, eventName) => {
  try {
    const payload = {
      to: organizerEmail,
      subject: `Offer Rejected: ${eventName}`,
      body: `Hi ${organizerName},\n\n${doctorName} has rejected your offer for ${eventName}.${platformText}`,
      html: `<div style="font-family: Arial, sans-serif;"><p>Hi ${organizerName},</p><p><strong>${doctorName}</strong> has rejected your offer for <strong>${eventName}</strong>.</p>${platformHtml}</div>`,
      type: 'offer_rejected'
    };

    return await sendEmailDirect(payload);
  } catch (err) {
    console.error(`[jobOfferService] Error sending rejection email:`, err);
    throw err;
  }
};

export const sendSelectionEmail = async (doctorEmail, doctorName, eventName, organizerName) => {
  try {
    const payload = {
      to: doctorEmail,
      subject: `You were selected for ${eventName}`,
      body: `Hi ${doctorName},\n\nCongratulations! ${organizerName} has officially selected you for ${eventName}.${platformText}`,
      html: `<div style="font-family: Arial, sans-serif;"><p>Hi ${doctorName},</p><p>Congratulations! <strong>${organizerName}</strong> has officially selected you for <strong>${eventName}</strong>.</p>${platformHtml}</div>`,
      type: 'offer_selected'
    };

    return await sendEmailDirect(payload);
  } catch (err) {
    console.error(`[jobOfferService] Error sending selection email:`, err);
    throw err;
  }
};

// STEP 6: TEST THE EDGE FUNCTION DIRECTLY
// Exposed to window for easy execution via Browser Developer Tools Console
if (typeof window !== 'undefined') {
  window.testSendEmailEdgeFunction = async (testEmail = "test@medsmc.com") => {
    console.group("🧪 STEP 6: Testing Edge Function Direct Call");
    console.log("Initializing test sequence...");
    
    try {
      console.log("Calling supabase.functions.invoke('send-email-supabase')...");
      const { data, error } = await supabase.functions.invoke('send-email-supabase', {
        body: {
          to: testEmail,
          subject: 'Diagnostic Test Email',
          body: 'This is a test to verify Edge Function functionality.',
          type: 'diagnostic_test'
        }
      });
      
      console.log("Raw Response Data:", data);
      
      if (error) {
        console.error("❌ Diagnostic Test Failed. Full error object:", error);
      } else if (data && data.success === false) {
        console.error("❌ Diagnostic Test returned application error:", data.error);
      } else {
        console.log("✅ Diagnostic Test Succeeded! Email sent.");
      }
      
      console.groupEnd();
      return { data, error };
    } catch (e) {
      console.error("❌ Diagnostic Test Threw Exception:", e);
      console.groupEnd();
      return { error: e };
    }
  };
  
  // Also expose the job offer function specifically for full flow testing
  window.testJobOfferFlow = async (testEmail = "test@medsmc.com") => {
    console.group("🧪 Testing Job Offer Email Flow");
    try {
      const result = await sendJobOfferEmail(
        testEmail,
        "Dr. Test",
        "Test Medical Event",
        "Hospital A, 10 AM",
        "Admin User",
        "Please accept this test offer."
      );
      console.log("✅ Flow successful:", result);
      console.groupEnd();
      return result;
    } catch (e) {
      console.error("❌ Flow failed:", e);
      console.groupEnd();
      return { error: e.message };
    }
  };
}