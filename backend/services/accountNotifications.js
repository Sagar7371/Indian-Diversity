function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
}

export async function sendAccountNotification({ event, user }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.AUTH_NOTIFICATION_TO || 'yadavsagr1409@gmail.com';
  const from = process.env.AUTH_NOTIFICATION_FROM;
  if (!apiKey || !from) {
    console.warn('[account notification] Not sent: RESEND_API_KEY or AUTH_NOTIFICATION_FROM is missing.');
    return;
  }

  const label = event === 'register' ? 'New account created' : 'Successful login';
  const createdAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'long' });
  const email = escapeHtml(user.email);
  const name = escapeHtml(user.name);
  const userId = escapeHtml(user.id || user._id);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Indian Diversity: ${label}`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033"><h2>${label}</h2><p>A user has ${event === 'register' ? 'created an account' : 'logged in'} to Indian Diversity.</p><p><b>Name:</b> ${name}<br><b>Email:</b> ${email}<br><b>User ID:</b> ${userId}<br><b>Time (IST):</b> ${escapeHtml(createdAt)}</p><hr><p style="color:#667085;font-size:13px">For security, passwords and authentication tokens are never included in this notification.</p></div>`
    })
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('[account notification] Email provider rejected notification:', response.status, detail.slice(0, 300));
  }
}
