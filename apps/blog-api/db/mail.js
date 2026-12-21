const nodemailer = require('nodemailer');
const config = require("config");
const mailConfig = config.get('mail')

// 端口决定传输层加密方式：
//   465   → 隐式 TLS（SMTPS），secure: true
//   587/25 → 明文连接后 STARTTLS，secure: false（写死 true 会握手失败）
// 飞书 SMTP（smtp.feishu.cn）两种都支持：465(SSL) 或 587(STARTTLS)。
// 如需强制，可用环境变量 SMTP_SECURE=true/false 覆盖。
const resolveSecure = () => {
  const override = mailConfig.smtp_secure || process.env.SMTP_SECURE;
  if (override !== undefined && override !== null && String(override).trim() !== '') {
    return String(override).trim().toLowerCase() === 'true' || String(override).trim() === '1';
  }
  return Number(mailConfig.smtp_port) === 465;
};

const isConfigured = Boolean(
  mailConfig.smtp_host && mailConfig.smtp_user && mailConfig.smtp_password
);

// 仅当 host/user/password 三项齐备时才创建 transporter；缺任一则导出 null，
// 调用方据此跳过发信，避免启动即崩。正常配置了 SMTP（如飞书）就会真正建连。
// 未配置时显式告警一次，避免「以为在发、其实静默不发」。
if (!isConfigured) {
  console.warn('[mail] SMTP 未配置完整（smtp_host/smtp_user/smtp_password 至少一项为空），本次运行不发送邮件；请检查 SMTP_HOST / SMTP_USER / SMTP_PASSWORD。');
}

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: mailConfig.smtp_host,
      port: Number(mailConfig.smtp_port) || 465,
      secure: resolveSecure(),
      auth: {
        user: mailConfig.smtp_user,
        pass: mailConfig.smtp_password,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    })
  : null

module.exports = transporter;
