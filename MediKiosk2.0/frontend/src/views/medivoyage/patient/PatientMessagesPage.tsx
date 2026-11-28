import { useState } from 'react';
import {
  MessageSquare,
  Send,
  Paperclip,
  ShieldCheck,
  FileText,
  Download,
} from 'lucide-react';
import { usePatient } from './PatientContext';

export function PatientMessagesPage() {
  const { messages, sendMessage, activeCase } = usePatient();

  const [inputContent, setInputContent] = useState('');
  const [selectedAttachment, setSelectedAttachment] = useState<string | null>(null);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputContent.trim()) {
      sendMessage(
        inputContent.trim(),
        selectedAttachment || undefined,
        selectedAttachment ? '1.2 MB' : undefined
      );
      setInputContent('');
      setSelectedAttachment(null);
    }
  };

  const handleQuickTemplate = (template: string) => {
    setInputContent(template);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-zinc-950 text-white">
              <MessageSquare className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Encrypted Clinical Desk
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Secure Messages with Hospital Desk
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Directly communicate with your dedicated international patient liaison for visa letters,
            arrival flight schedules, lodging questions, and post-arrival care coordination.
          </p>
        </div>

        {/* Coordinator Status Badge */}
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div className="relative">
            <div className="h-10 w-10 rounded-full bg-zinc-950 text-white font-bold flex items-center justify-center text-xs">
              ER
            </div>
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Elena Rostova</div>
            <div className="text-[10px] text-slate-500">
              Apollo International Patient Desk · Online
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold">
              Avg. response: &lt; 15 mins
            </div>
          </div>
        </div>
      </div>

      {/* Messaging Console Window */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col h-[600px]">
        {/* Thread Info Bar */}
        <div className="bg-slate-50/80 px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Thread:</span>
            <span className="text-slate-600">Case {activeCase.id} (Apollo Greams Road Corridor)</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-[11px]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>End-to-End Encrypted</span>
          </div>
        </div>

        {/* Message Thread Scroll Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.sender === 'patient';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-xl ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                    isMe
                      ? 'bg-zinc-950'
                      : 'bg-zinc-700'
                  }`}
                >
                  {isMe ? 'JV' : 'ER'}
                </div>

                {/* Message Bubble */}
                <div className="space-y-1">
                  <div className={`flex items-center gap-2 text-[10px] text-slate-400 ${isMe ? 'justify-end' : ''}`}>
                    <span className="font-bold text-slate-700">{msg.senderName}</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  <div
                    className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      isMe
                        ? 'bg-zinc-950 text-white rounded-tr-xs shadow-xs'
                        : 'bg-slate-100 text-slate-800 rounded-tl-xs border border-slate-200/60'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {/* Attachment preview if present */}
                    {msg.attachmentName && (
                      <div
                        className={`mt-3 p-2.5 rounded-xl flex items-center justify-between gap-3 text-xs ${
                          isMe
                            ? 'bg-white/10 text-white border border-white/20'
                            : 'bg-white text-slate-800 border border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
                          <span className="truncate font-medium">{msg.attachmentName}</span>
                          {msg.attachmentSize && (
                            <span className="text-[10px] opacity-75">({msg.attachmentSize})</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => alert(`Downloading ${msg.attachmentName}...`)}
                          className="p-1 rounded-md hover:bg-black/10 transition"
                          title="Download attachment"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Inquiry Templates */}
        <div className="px-6 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
            Quick Inquiries:
          </span>
          <button
            type="button"
            onClick={() => handleQuickTemplate('Could you please email the official visa invitation letter with hospital registration seal?')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-medium whitespace-nowrap transition"
          >
            Request Visa Invitation Letter
          </button>
          <button
            type="button"
            onClick={() => handleQuickTemplate('Our flight arrives at Chennai International Airport on BA35 at 04:30 AM. Will the escort driver meet us at gate 4?')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-medium whitespace-nowrap transition"
          >
            Confirm Airport Transfer Timing
          </button>
          <button
            type="button"
            onClick={() => handleQuickTemplate('Could we arrange a low-sodium diabetic meal plan for the inpatient private room?')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-medium whitespace-nowrap transition"
          >
            Special Dietary Requirements
          </button>
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-200 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedAttachment(
                selectedAttachment ? null : 'Pre_Op_Cardiac_Enzymes_London.pdf'
              );
            }}
            className={`p-2.5 rounded-xl border transition flex items-center gap-1.5 text-xs font-semibold ${
              selectedAttachment
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title="Attach Medical Vault Document"
          >
            <Paperclip className="h-4 w-4" />
            <span className="hidden sm:inline">
              {selectedAttachment ? 'Attachment Added' : 'Attach Vault Doc'}
            </span>
          </button>

          <input
            type="text"
            placeholder="Write a message to Elena Rostova..."
            value={inputContent}
            onChange={(e) => setInputContent(e.target.value)}
            className="flex-1 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-900 focus:bg-white focus:border-zinc-950 shadow-2xs"
          />

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 min-h-[44px]"
          >
            <span>Send</span>
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
