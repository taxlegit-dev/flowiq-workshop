// Ways to reach FlowIQ on the public pages (Agent page, sign-in): the social icons and the floating Call and
// WhatsApp buttons. Links come from lib/contact.js. Not used on the dashboard, where the buttons would cover work.
import { PHONE } from "@/lib/contact";
import "./reach.css";

const PATHS = {
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8v.01" /></>,
  facebook: <path d="M14.5 8.5H17V4.8h-2.6A4 4 0 0 0 10.4 8.8v2.4H7.8v3.6h2.6V21h3.6v-6.2h2.6l.5-3.6H14V9.6a1.1 1.1 0 0 1 1.1-1.1z" />,
  linkedin: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8.2 10.5v6M8.2 7.6v.01M11.8 16.5v-6M11.8 13.2a2.6 2.6 0 0 1 5.2 0v3.3" /></>,
  youtube: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10.3 9.4 4.3 2.6-4.3 2.6z" /></>,
  phone: <path d="M6.6 3.5h2.6l1.6 4.2-2 1.3a11.5 11.5 0 0 0 6.2 6.2l1.3-2 4.2 1.6v2.6a2 2 0 0 1-2.2 2A16.8 16.8 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" />,
  whatsapp: <><path d="M3.6 20.4 4.9 16A8.6 8.6 0 1 1 8.1 19.2z" /><path d="M9.2 8.3c-.3 2.9 3 6.6 6.4 6.6l.9-1.5-2-1-1 .9a4.7 4.7 0 0 1-2.4-2.4l.9-1-1-2z" /></>,
};
export const Glyph = ({ n, s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[n]}</svg>
);

export default function Reach() {
  return (
    <div className="rc">
      <a className="rc-btn rc-call" href={PHONE.tel} aria-label={`Call FlowIQ on ${PHONE.label}`} title={`Call ${PHONE.label}`}><Glyph n="phone" s={24} /></a>
      <a className="rc-btn rc-wa" href={PHONE.wa} target="_blank" rel="noopener noreferrer" aria-label={`Message FlowIQ on WhatsApp, ${PHONE.label}`} title="WhatsApp"><Glyph n="whatsapp" s={26} /></a>
    </div>
  );
}
