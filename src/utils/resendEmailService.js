export const sendDirectEmail = async ({ to, subject, html, text, from = 'MEDSMC <onboarding@resend.dev>' }) => {
  const apiKey = import.meta.env.VITE_RESEND_API_KEY;
  
  if (!apiKey) {
    console.error('[ResendService] Missing VITE_RESEND_API_KEY');
    throw new Error('VITE_RESEND_API_KEY is not defined in environment variables.');
  }

  console.log(`[ResendService] Sending direct email to ${to} with subject: ${subject}`);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text
      })
    });

    const data = await response.json();
    console.log('[ResendService] API Response:', { status: response.status, data });

    if (!response.ok) {
      throw new Error(data.message || JSON.stringify(data));
    }

    return {
      success: true,
      messageId: data.id,
      data
    };
  } catch (error) {
    console.error('[ResendService] Error calling Resend API:', error);
    throw error;
  }
};