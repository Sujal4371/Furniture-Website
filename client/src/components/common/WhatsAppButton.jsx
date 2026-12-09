import { MessageCircle } from 'lucide-react';

export default function WhatsAppButton() {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER || '919000000000';
  const text = encodeURIComponent(
    'Hello SMF Furnitures Concierge, I would like assistance choosing furniture.'
  );
  const href = `https://wa.me/${number}?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SMF Furnitures on WhatsApp"
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] text-white shadow-lg hover:scale-105 transition-transform text-xs font-semibold"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="hidden sm:inline">WhatsApp Concierge</span>
    </a>
  );
}
