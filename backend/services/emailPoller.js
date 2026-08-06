// IMAP-based inbound email poller for Gmail (App Password) or other IMAP servers
// Reads unread messages, generates AI reply, and sends response via SMTP
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const { sendEmail } = require('./email');
const { getChatResponse } = require('./aiService');

let client;
let polling = false;
let timer = null;

async function connectImap() {
  const { IMAP_HOST, IMAP_PORT, IMAP_SECURE, IMAP_USER, IMAP_PASS } = process.env;
  if (!IMAP_HOST || !IMAP_PORT || !IMAP_USER || !IMAP_PASS) {
    console.warn('IMAP not configured; inbound email polling disabled.');
    return null;
  }
  const secure = String(IMAP_SECURE || 'true').toLowerCase() === 'true';
  const port = Number(IMAP_PORT);
  const c = new ImapFlow({
    host: IMAP_HOST,
    port,
    secure,
    auth: { user: IMAP_USER, pass: IMAP_PASS }
  });
  await c.connect();
  return c;
}

async function processUnread() {
  if (!client) return;
  const lock = await client.getMailboxLock('INBOX');
  try {
    // Search unseen messages
    const unseen = await client.search({ seen: false });
    for await (let msg of client.fetch(unseen, { source: true, envelope: true })) {
      try {
        const parsed = await simpleParser(msg.source);
        const fromAddr = parsed.from?.value?.[0]?.address;
        // Skip self-sent emails to avoid loops
        const selfUser = (process.env.EMAIL_FROM && /<([^>]+)>/.exec(process.env.EMAIL_FROM)?.[1]) || process.env.SMTP_USER;
        if (fromAddr && selfUser && fromAddr.toLowerCase() === selfUser.toLowerCase()) {
          console.log('poller skip self email from', fromAddr);
          await client.messageFlagsAdd(msg.uid, ['\\Seen']);
          continue;
        }
        const subject = (parsed.subject || 'Your health query').trim();
        const content = (parsed.text?.trim() || parsed.html?.replace(/<[^>]+>/g, ' ') || subject)?.trim();
        if (!fromAddr || !content) {
          console.warn('poller skip: missing from/content', { fromAddr, hasText: !!parsed.text, hasHtml: !!parsed.html, subject });
          continue;
        }
        console.log('poller processing email from', fromAddr, 'subject:', subject);
        const userId = `email_${fromAddr}`;
        const ai = await getChatResponse(content, userId, 'hi');
        const replyText = ai?.response || 'Thanks for your message.';
        await sendEmail({ to: fromAddr, subject: `Re: ${subject}`, text: replyText });
        // Mark as seen
        await client.messageFlagsAdd(msg.uid, ['\\Seen']);
      } catch (e) {
        console.error('poller message error:', e?.message || e);
      }
    }
  } finally {
    lock.release();
  }
}

async function processRecent({ limit = 5, fromContains, subjectContains, includeSeen = false } = {}) {
  // Ensure we have a client
  if (!client) {
    client = await connectImap();
    if (!client) return { ok: false, error: 'imap-not-configured' };
  }
  const lock = await client.getMailboxLock('INBOX');
  try {
    const criteria = includeSeen ? {} : { seen: false };
    const all = await client.search(criteria);
    if (!all || all.length === 0) return { ok: true, processed: 0 };
    const selected = all.slice(-limit);
    let processed = 0;
    for await (let msg of client.fetch(selected, { source: true, envelope: true })) {
      try {
        const parsed = await simpleParser(msg.source);
        const fromAddr = parsed.from?.value?.[0]?.address || '';
        const subject = (parsed.subject || '').trim();
        if (fromContains && !fromAddr.toLowerCase().includes(String(fromContains).toLowerCase())) continue;
        if (subjectContains && !subject.toLowerCase().includes(String(subjectContains).toLowerCase())) continue;
        const content = (parsed.text?.trim() || parsed.html?.replace(/<[^>]+>/g, ' ') || subject)?.trim();
        if (!fromAddr || !content) continue;
        console.log('manual process email from', fromAddr, 'subject:', subject);
        const ai = await getChatResponse(content, `email_${fromAddr}`, 'hi');
        const replyText = ai?.response || 'Thanks for your message.';
        await sendEmail({ to: fromAddr, subject: `Re: ${subject || 'Your health query'}`, text: replyText });
        await client.messageFlagsAdd(msg.uid, ['\\Seen']);
        processed++;
      } catch (e) {
        console.error('processRecent error:', e?.message || e);
      }
    }
    return { ok: true, processed };
  } finally {
    lock.release();
  }
}

async function startEmailPoller() {
  if (polling) return;
  try {
    client = await connectImap();
    if (!client) return;
    polling = true;
    console.log('📧 Email poller started');
    // Initial run
    await processUnread();
    // Lightweight periodic polling (every 15s) for reliability
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      processUnread().catch(e => console.error('poller interval error:', e?.message || e));
    }, 15000);
    // Also try to process on new exists notifications (if emitted)
    client.on('exists', async () => {
      try { await processUnread(); } catch (e) { console.error('poller exists error:', e?.message || e); }
    });
  } catch (e) {
    console.error('Email poller failed to start:', e?.message || e);
  }
}

module.exports = { startEmailPoller, processUnread, processRecent };
