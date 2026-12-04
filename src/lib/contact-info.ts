// Phone numbers and emails in messages are hidden by the database (see the
// 20261204_hide_contact_in_messages migration) to keep sales on SaddleUp. These mirror its patterns
// so the message box can say so before someone sends one.

export const HIDDEN_TOKEN = '[contact info hidden]';

const PATTERNS = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  /[A-Za-z0-9._%+-]+\s*(\(at\)|\[at\]|\sat\s)\s*[A-Za-z0-9-]+\s*(\.|\(dot\)|\[dot\]|\sdot\s)\s*(com|net|org|edu|us|co)\b/i,
  /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/
];

export const hasContactInfo = (text: string) => PATTERNS.some((p) => p.test(text));

export const CONTACT_WARNING =
  'Phone numbers and emails are hidden in messages. Keep the conversation here: buying on SaddleUp gets you the 5-day trial and your payment held until you’re happy. Sales made off the site aren’t protected.';

export const CONTACT_HIDDEN_NOTE =
  'SaddleUp hides phone numbers and emails. Buy and sell here to keep the 5-day trial and payment protection.';
