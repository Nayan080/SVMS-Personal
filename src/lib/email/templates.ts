export interface LeadEmailData {
  enquiryReference: string;
  submittedAt: string;
  sourcePage: '/' | '/demo';
  fullName: string;
  workEmail: string;
  phone?: string;
  companyName?: string;
  totalOffices?: number;
  address?: string;
  message?: string;
}

export interface RenderedEmailTemplate {
  subject: string;
  htmlBody: string;
  textBody: string;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatOptional(value: string | number | undefined): string {
  if (value === undefined || value === null || value === '') return 'Not provided';
  return String(value);
}

function formatSubmittedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toUTCString();
}

export function buildCustomerConfirmationEmail(data: {
  fullName: string;
  enquiryReference: string;
}): RenderedEmailTemplate {
  const safeName = escapeHtml(data.fullName);
  const safeRef = escapeHtml(data.enquiryReference);
  const subject = 'Thank You for Your Interest in SegueVisit!';

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#0f172a;padding:24px 32px;border-bottom:3px solid #06b6d4;">
              <span style="font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">Segue<span style="color:#22d3ee;">Visit</span></span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0f172a;">Thank you for your interest in SegueVisit</h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Hello ${safeName},</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                We have received your demo enquiry. Thank you for reaching out to learn more about SegueVisit.
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">
                Our team will review your requirements and contact you to coordinate the next steps.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0891b2;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:4px;">Enquiry Reference</div>
                    <div style="font-size:16px;font-weight:700;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">${safeRef}</div>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                Best regards,<br />
                <strong style="color:#0f172a;">The SegueVisit Team</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
              This is an automated confirmation of your demo enquiry submitted on SegueVisit.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textBody = [
    `Hello ${data.fullName},`,
    '',
    'Thank you for your interest in SegueVisit.',
    'We have received your demo enquiry. Our team will review your requirements and contact you to coordinate the next steps.',
    '',
    `Enquiry Reference: ${data.enquiryReference}`,
    '',
    'Best regards,',
    'The SegueVisit Team',
  ].join('\n');

  return { subject, htmlBody, textBody };
}

export function buildOwnerLeadNotificationEmail(data: LeadEmailData): RenderedEmailTemplate {
  const subject = 'New Demo Enquiry | SegueVisit';
  const submittedReadable = formatSubmittedTimestamp(data.submittedAt);

  const rows: Array<[string, string]> = [
    ['Enquiry Reference', data.enquiryReference],
    ['Submitted At', submittedReadable],
    ['Source Page', data.sourcePage],
    ['Full Name', data.fullName],
    ['Work Email', data.workEmail],
    ['Phone', formatOptional(data.phone)],
    ['Company', formatOptional(data.companyName)],
    ['Total Offices', formatOptional(data.totalOffices)],
    ['Address', formatOptional(data.address)],
    ['Message', formatOptional(data.message)],
  ];

  const htmlRows = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;width:170px;font-size:13px;font-weight:600;color:#475569;vertical-align:top;background-color:#f8fafc;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;vertical-align:top;word-break:break-word;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join('');

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="max-width:640px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#0f172a;padding:22px 28px;border-bottom:3px solid #06b6d4;">
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#22d3ee;margin-bottom:4px;">Lead Notification</div>
              <div style="font-size:20px;font-weight:700;color:#ffffff;">New Demo Enquiry | SegueVisit</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#334155;">
                A new Book a Demo enquiry has been submitted and validated.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;border-collapse:collapse;">
                ${htmlRows}
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              Reply directly to this email to respond to ${escapeHtml(data.fullName)} (${escapeHtml(data.workEmail)}).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textBody = [
    'New Demo Enquiry | SegueVisit',
    '================================',
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ].join('\n');

  return { subject, htmlBody, textBody };
}
