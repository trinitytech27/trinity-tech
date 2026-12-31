/** Pure, offline social replies shared by server and client. No sales CTA. */
export function socialReply(raw) {
  const q = String(raw).toLowerCase().trim().replace(/[.!?]+$/g, "").trim();
  if (/^(?:happy|merry)\s+christmas(?:\s+(?:to you|spideyy|too))*$/i.test(q)) return "Merry Christmas to you too! Wishing you and your family joy, peace and a wonderful holiday.";
  if (/^happy new year(?:\s+(?:to you|spideyy|too))*$/i.test(q)) return "Happy New Year! Wishing you a healthy, happy and successful year ahead.";
  if (/^(?:happy|merry)\s+(?:diwali|deepavali|sankranti|easter|eid)(?:\s+to you)?$/i.test(q)) return "Happy celebrations to you too! I hope you have a wonderful time with your loved ones.";
  if (/^(?:hi+|hello|hey|namaste|namaskaram|good morning|good afternoon|good evening)(?:\s+(?:there|spideyy|spidey))*$/i.test(q)) return "Hello! Nice to meet you. How can I help?";
  if (/^(?:hi+|hello|hey)?[, ]*how (?:are you|is it going)(?:\s+spideyy)?$/i.test(q)) return "I'm doing well, thanks for asking! How are you?";
  if (/^(?:thank you|thanks|thankyou|thx)(?:\s+(?:so much|a lot|spideyy|very much))?$/i.test(q)) return "You're welcome! Happy to help.";
  if (/^(?:bye|goodbye|good night|see you|take care)(?:\s+spideyy)?$/i.test(q)) return "Take care! Hope to see you again soon.";
  return null;
}