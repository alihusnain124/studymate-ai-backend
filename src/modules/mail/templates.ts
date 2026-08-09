const WRAPPER_START = (preheader: string) => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>StudyMate AI</title>
  </head>
  <body style="margin:0; padding:0; background-color:#f2f2f2; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <span style="display:none; font-size:1px; color:#f2f2f2; line-height:1px; max-height:0; max-width:0; opacity:0; overflow:hidden;">
      ${preheader}
    </span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2f2f2; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px; width:100%; background-color:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e4e4e4;">
            <tr>
              <td style="background-color:#0a0a0a; padding:28px 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:36px; height:36px; background-color:#d1a250; border-radius:9px; text-align:center; vertical-align:middle; font-size:16px; font-weight:700; color:#1a1200;">
                      SM
                    </td>
                    <td style="padding-left:10px; font-size:16px; font-weight:700; color:#fafafa;">
                      StudyMate&nbsp;AI
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 28px;">`;

const WRAPPER_END = `
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px; border-top:1px solid #e4e4e4;">
                <p style="margin:0; font-size:12px; line-height:18px; color:#8a8a8a;">
                  AI assistance for preparation — not official immigration advice.<br />
                  If you didn't request this email, you can safely ignore it.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px;">
    <tr>
      <td style="background-color:#0a0a0a; border-radius:10px;">
        <a href="${href}" style="display:inline-block; padding:13px 26px; font-size:14px; font-weight:600; color:#fafafa; text-decoration:none;">
          ${label}
        </a>
      </td>
    </tr>
  </table>`;
}

export function verificationEmailTemplate(link: string): string {
  return `${WRAPPER_START("Verify your StudyMate AI email address")}
    <h1 style="margin:0 0 12px; font-size:20px; color:#0a0a0a;">Verify your email</h1>
    <p style="margin:0 0 4px; font-size:14px; line-height:22px; color:#4a4a4a;">
      Welcome to StudyMate AI. Confirm your email address to secure your account and unlock
      the full workspace.
    </p>
    ${button("Verify email address", link)}
    <p style="margin:20px 0 0; font-size:12px; line-height:18px; color:#9a9a9a;">
      This link expires in 24 hours. If the button doesn't work, copy and paste this URL:<br />
      <span style="color:#0a0a0a; word-break:break-all;">${link}</span>
    </p>
  ${WRAPPER_END}`;
}

export function passwordResetEmailTemplate(link: string): string {
  return `${WRAPPER_START("Reset your StudyMate AI password")}
    <h1 style="margin:0 0 12px; font-size:20px; color:#0a0a0a;">Reset your password</h1>
    <p style="margin:0 0 4px; font-size:14px; line-height:22px; color:#4a4a4a;">
      We received a request to reset your password. Click below to choose a new one.
    </p>
    ${button("Reset password", link)}
    <p style="margin:20px 0 0; font-size:12px; line-height:18px; color:#9a9a9a;">
      This link expires in 1 hour. If you didn't request this, your password is still safe —
      no changes have been made.
    </p>
  ${WRAPPER_END}`;
}

export function consultantInvitationEmailTemplate(consultantName: string, link: string): string {
  return `${WRAPPER_START(`${consultantName} invited you to StudyMate AI`)}
    <h1 style="margin:0 0 12px; font-size:20px; color:#0a0a0a;">You're invited to work with ${consultantName}</h1>
    <p style="margin:0 0 4px; font-size:14px; line-height:22px; color:#4a4a4a;">
      ${consultantName} would like to help manage your study-abroad application on StudyMate AI.
    </p>
    ${button("Accept invitation", link)}
    <p style="margin:20px 0 0; font-size:12px; line-height:18px; color:#9a9a9a;">
      This link expires in 7 days. If the button doesn't work, copy and paste this URL:<br />
      <span style="color:#0a0a0a; word-break:break-all;">${link}</span>
    </p>
  ${WRAPPER_END}`;
}

export function loginOtpEmailTemplate(code: string): string {
  const spacedCode = code.split("").join(" ");
  return `${WRAPPER_START(`Your StudyMate AI login code is ${code}`)}
    <h1 style="margin:0 0 12px; font-size:20px; color:#0a0a0a;">Your login code</h1>
    <p style="margin:0 0 4px; font-size:14px; line-height:22px; color:#4a4a4a;">
      Enter this code to finish logging in to StudyMate AI.
    </p>
    <div style="margin:24px 0 4px; padding:18px 0; background-color:#f2f2f2; border-radius:10px; text-align:center;">
      <span style="font-size:30px; font-weight:700; letter-spacing:6px; color:#0a0a0a; font-family:ui-monospace,SFMono-Regular,Consolas,monospace;">
        ${spacedCode}
      </span>
    </div>
    <p style="margin:20px 0 0; font-size:12px; line-height:18px; color:#9a9a9a;">
      This code expires in 10 minutes. If you didn't try to log in, you can ignore this email.
    </p>
  ${WRAPPER_END}`;
}
