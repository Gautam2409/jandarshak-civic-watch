import React, { useState } from 'react';
import { Check, Copy, MessageCircle, X } from 'lucide-react';
import { useCivic } from '../context/CivicContext';

export const ShareModal: React.FC = () => {
  const { sharePayload, closeShare, lang } = useCivic();
  const [copied, setCopied] = useState(false);

  if (!sharePayload) return null;

  const fullMessage = `${sharePayload.title}\n\n${sharePayload.body}\n\n${sharePayload.url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors on non-https local environments
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#18212D]/50 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={closeShare}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#FAF7F2] border border-[#C9BCAE] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E2D9CC]">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#B54724]">
              {lang === 'hi' ? 'नागरिक जानकारी साझा करें' : 'Share Civic Card'}
            </p>
            <h3 className="font-editorial text-lg font-semibold text-[#18212D] mt-0.5">
              {lang === 'hi' ? 'व्हाट्सऐप या लिंक कॉपी करें' : 'Ready for WhatsApp & Family Groups'}
            </h3>
          </div>
          <button
            onClick={closeShare}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#525E6B] hover:bg-[#F3EDE3] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-white border border-[#E2D9CC] p-4 text-sm text-[#18212D] whitespace-pre-line leading-relaxed max-h-64 overflow-y-auto">
            {fullMessage}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E6B52] hover:bg-[#175541] text-white font-semibold text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{lang === 'hi' ? 'WhatsApp पर भेजें' : 'Send on WhatsApp'}</span>
            </a>
            <button
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#C9BCAE] hover:bg-[#F3EDE3] text-[#18212D] font-semibold text-sm transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#1E6B52]" /> : <Copy className="w-4 h-4" />}
              <span>
                {copied
                  ? lang === 'hi'
                    ? 'कॉपी हो गया!'
                    : 'Copied!'
                  : lang === 'hi'
                  ? 'टेक्स्ट कॉपी करें'
                  : 'Copy message'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
