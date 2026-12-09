const MAX_BODY_BYTES = 12_000;
const MAX_FIELD_LENGTHS = {
  name: 120,
  organisation: 160,
  email: 254,
  interest: 100,
  message: 4_000,
};
const OPTIONAL_FIELD_LENGTHS = {
  org_type: 60,
  jurisdiction: 100,
  destination: 60,
  volume_band: 40,
  timeline: 40,
  kyc_readiness: 80,
  next_step: 80,
  sector: 120,
  timeframe: 40,
};
const BUYER_REQUIRED_FIELDS = ['org_type', 'jurisdiction', 'kyc_readiness'];
const QUALIFICATION_LABELS = {
  org_type: 'Organisation type',
  jurisdiction: 'Jurisdiction of incorporation',
  destination: 'Destination / refining route',
  volume_band: 'Indicative volume band',
  timeline: 'Timeline',
  kyc_readiness: 'KYC readiness',
  next_step: 'Preferred next step',
  sector: 'Sector',
  timeframe: 'Timeframe',
};

function asText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  }[character]));
}

function invalid(res, message = 'Please review the highlighted information and try again.') {
  return res.status(400).json({ ok: false, message });
}

function makeReference() {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `OOME-${ymd}-${rand}`;
}

function buildText(fields) {
  const lines = [
    'New OOME Minerals website enquiry',
    `Reference: ${fields.reference}`,
    `Source page: ${fields.source || 'contact'}`,
    '',
    `Name: ${fields.name}`,
    `Organisation: ${fields.organisation}`,
    `Business email: ${fields.email}`,
    `Enquiry type: ${fields.interest}`,
  ];
  const qualification = Object.entries(QUALIFICATION_LABELS).filter(([key]) => fields[key]);
  if (qualification.length) {
    lines.push('', 'Qualification details:');
    for (const [key, label] of qualification) lines.push(`${label}: ${fields[key]}`);
  }
  lines.push('', 'Commercial context:', fields.message);
  return lines.join('\n');
}

function buildAckText({ name, reference }) {
  return [
    `Dear ${name},`,
    '',
    'Thank you for your professional enquiry to OOME Minerals.',
    `Your enquiry reference is ${reference}. Please quote it in any follow-up.`,
    '',
    'What happens next: a human triage decision — proceed, clarify or decline — within two business days. If your enquiry proceeds, a qualification call is offered within five business days of triage.',
    '',
    'Please do not email sensitive documents such as passport copies, bank details or payment instructions. If your enquiry proceeds, we will provide a secure route.',
    '',
    'OOME Minerals · Accra, Ghana · Company No. CS170991022',
    'enquiries@oomeminerals.com · https://www.oomeminerals.com',
  ].join('\n');
}

function buildHtml(fields) {
  const rows = [
    ['Name', fields.name],
    ['Organisation', fields.organisation],
    ['Business email', fields.email],
    ['Enquiry type', fields.interest],
    ...Object.entries(QUALIFICATION_LABELS).filter(([key]) => fields[key]).map(([key, label]) => [label, fields[key]]),
  ].map(([label, value]) => `<tr><th align="left" style="padding:0 16px 10px 0;color:#655c4d">${label}</th><td style="padding:0 0 10px">${escapeHtml(value)}</td></tr>`).join('');

  return `<!doctype html><html><body style="margin:0;padding:24px;font-family:Arial,sans-serif;color:#1f1c17"><h2 style="margin:0 0 20px">New OOME Minerals website enquiry</h2><table cellpadding="0" cellspacing="0" role="presentation">${rows}</table><h3 style="margin:24px 0 8px">Commercial context</h3><p style="white-space:pre-wrap;margin:0">${escapeHtml(fields.message)}</p></body></html>`;
}

module.exports = async function enquiry(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed.' });
  }

  if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, message: 'Your enquiry is too large. Please keep it concise.' });
  }

  const isJson = String(req.headers['content-type'] || '').includes('application/json');
  let body;
  try {
    body = typeof req.body === 'string' && isJson ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch (_) {
    return invalid(res);
  }
  if (!isJson && body.consent === 'on') body.consent = true;
  const redirectThankYou = reference => {
    res.setHeader('Location', reference ? `/thank-you.html?ref=${encodeURIComponent(reference)}` : '/thank-you.html');
    return res.status(303).end();
  };
  if (asText(body.website)) {
    // Honeypot: acknowledge without delivering anything to discourage automated retries.
    return isJson ? res.status(202).json({ ok: true }) : redirectThankYou();
  }

  const fields = Object.fromEntries(Object.keys(MAX_FIELD_LENGTHS).map(key => [key, asText(body[key])]));
  for (const [key, max] of Object.entries(OPTIONAL_FIELD_LENGTHS)) {
    fields[key] = asText(body[key]).slice(0, max);
  }
  fields.source = asText(body.source).replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'contact';
  const reference = makeReference();
  fields.reference = reference;
  for (const [key, max] of Object.entries(MAX_FIELD_LENGTHS)) {
    if (!fields[key] || fields[key].length > max) return invalid(res);
  }
  if (!/^\S+@\S+\.\S+$/.test(fields.email) || body.consent !== true) return invalid(res);
  if (fields.interest === 'qualified-buyer') {
    for (const key of BUYER_REQUIRED_FIELDS) {
      if (!fields[key]) return invalid(res, 'Please complete the buyer qualification fields marked * and try again.');
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error('Contact service is not configured.');
    return res.status(503).json({ ok: false, message: 'The contact service is temporarily unavailable. Please try again later.' });
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || 'OOME Minerals <admin@oomeminerals.com>',
      to: [process.env.CONTACT_TO || 'admin@oomeminerals.com'],
      reply_to: fields.email,
      subject: `New OOME enquiry ${reference}: ${fields.interest} — ${fields.name}`,
      text: buildText(fields),
      html: buildHtml(fields),
    }),
  });

  if (!response.ok) {
    console.error(`Resend delivery request failed with HTTP ${response.status}.`);
    return res.status(502).json({ ok: false, message: 'We could not send your enquiry at present. Please try again shortly.' });
  }

  // Acknowledgement to the enquirer: immediate, with reference and triage timeline.
  // Non-fatal: the enquiry itself is already delivered above.
  try {
    const ack = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'OOME Minerals <admin@oomeminerals.com>',
        to: [fields.email],
        reply_to: 'enquiries@oomeminerals.com',
        subject: `OOME Minerals enquiry received — reference ${reference}`,
        text: buildAckText(fields),
      }),
    });
    if (!ack.ok) console.error(`Acknowledgement delivery failed with HTTP ${ack.status}.`);
  } catch (error) {
    console.error('Acknowledgement delivery failed.', error);
  }

  return isJson ? res.status(202).json({ ok: true, reference, message: 'Thank you. Your enquiry has been sent to OOME for review.' }) : redirectThankYou(reference);
};

module.exports._private = { asText, escapeHtml, buildText, buildHtml, buildAckText };
