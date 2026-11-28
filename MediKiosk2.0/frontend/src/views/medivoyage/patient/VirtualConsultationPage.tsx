import { useState } from 'react';
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  MessageSquare,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Send,
  User,
} from 'lucide-react';
import { usePatient } from './PatientContext';

export function VirtualConsultationPage() {
  const { profile } = usePatient();

  const [callStatus, setCallStatus] = useState<'scheduled' | 'connected' | 'ended'>('connected');
  const [micMuted, setMicMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [activeTab, setActiveTab] = useState<'clinical_notes' | 'chat'>('clinical_notes');

  const [inCallMessages, setInCallMessages] = useState<{ sender: string; text: string; time: string }[]>([
    {
      sender: 'Dr. Rajesh Sharma',
      text: 'Good afternoon Johnathan. Can you hear me clearly? I am reviewing your 128-slice CT scan right now.',
      time: '14:01',
    },
    {
      sender: 'Johnathan Vance',
      text: 'Yes Dr. Sharma, loud and clear. Thank you for taking this call.',
      time: '14:02',
    },
    {
      sender: 'Dr. Rajesh Sharma',
      text: 'The 85% proximal LAD stenosis is an ideal indication for minimally invasive MIDCAB revascularization. Left mammary artery conduit is planned.',
      time: '14:04',
    },
  ]);

  const [chatInput, setChatInput] = useState('');

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim()) {
      setInCallMessages((prev) => [
        ...prev,
        {
          sender: profile.name,
          text: chatInput.trim(),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setChatInput('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-zinc-950 text-white">
              <Video className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pre-Travel Telehealth Room
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Virtual Surgical Consultation Room
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Encrypted HD video corridor connecting international patients directly with lead operating surgeons
            for pre-operative evaluation, CT scan walk-through, and travel clearance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            {callStatus === 'connected' ? 'Encrypted Stream Active' : 'Room Ready'}
          </span>
        </div>
      </div>

      {/* Main Video Call and Clinical Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Video Room Screen */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-100 rounded-3xl overflow-hidden aspect-video relative flex items-center justify-center shadow-sm border border-slate-200">
            {callStatus === 'connected' ? (
              <>
                {/* Doctor Video Feed Simulation */}
                <div className="relative w-full h-full">
                  <img
                    src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=1200&q=80"
                    alt="Doctor Video"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/50 via-transparent to-zinc-950/20" />

                  {/* Doctor Info Overlay */}
                  <div className="absolute top-4 left-4 flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 text-slate-900 shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold">Dr. Rajesh Sharma, MCh</span>
                    <span className="text-[10px] text-slate-500">| Apollo Hospitals Chennai</span>
                  </div>

                  {/* Patient Self-View Window (Picture-in-Picture) */}
                  <div className="absolute bottom-16 right-4 w-32 sm:w-40 aspect-video rounded-xl bg-white border-2 border-white overflow-hidden shadow-lg">
                    {videoOff ? (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-xs font-medium">
                        Camera Off
                      </div>
                    ) : (
                      <div className="w-full h-full bg-zinc-50 flex flex-col items-center justify-center p-2 text-center">
                        <User className="h-6 w-6 text-zinc-950 mb-1" />
                        <span className="text-[10px] font-bold text-slate-900 truncate max-w-full">
                          {profile.name} (You)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center p-8 text-slate-900 space-y-3">
                <div className="h-16 w-16 rounded-full bg-white border border-slate-200 mx-auto flex items-center justify-center shadow-2xs">
                  <VideoOff className="h-8 w-8 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Consultation Ended</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Clinical notes and post-call instructions have been synced to your medical vault.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCallStatus('connected')}
                  className="px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-xs font-bold text-white transition cursor-pointer min-h-[44px]"
                >
                  Reconnect Call
                </button>
              </div>
            )}

            {/* Video Controls Toolbar */}
            {callStatus === 'connected' && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/95 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-200 shadow-lg">
                <button
                  type="button"
                  onClick={() => setMicMuted(!micMuted)}
                  className={`p-3 rounded-xl transition cursor-pointer ${
                    micMuted ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                >
                  {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setVideoOff(!videoOff)}
                  className={`p-3 rounded-xl transition cursor-pointer ${
                    videoOff ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  aria-label={videoOff ? 'Turn video on' : 'Turn video off'}
                >
                  {videoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setCallStatus('ended')}
                  className="p-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition flex items-center gap-1.5 px-4 font-bold text-xs cursor-pointer"
                >
                  <PhoneOff className="h-4 w-4" />
                  <span className="hidden sm:inline">End Call</span>
                </button>
              </div>
            )}
          </div>

          {/* Call Quality & Security Badge */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-2">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Peer-to-Peer 256-bit WebRTC Encryption · HIPAA & GDPR Compliant</span>
            </span>
            <span>Latency: 28 ms · 1080p HD</span>
          </div>
        </div>

        {/* Right Col: Shared Clinical Notes & In-Call Chat */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-5 flex flex-col h-[520px]">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 pb-2 mb-4 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('clinical_notes')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'clinical_notes'
                  ? 'bg-zinc-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Shared Clinical Notes</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'chat'
                  ? 'bg-zinc-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>In-Call Chat</span>
            </button>
          </div>

          {/* Tab 1: Clinical Notes & Vitals Shared with Doctor */}
          {activeTab === 'clinical_notes' ? (
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block text-xs">
                  Surgical Evaluation Findings:
                </span>
                <ul className="space-y-1 list-disc list-inside text-slate-600 text-[11px]">
                  <li>85% proximal LAD stenosis candidate for Left Internal Mammary Artery (LIMA) graft.</li>
                  <li>Good target vessel diameter (&gt; 1.75 mm).</li>
                  <li>Preserved ejection fraction (52%) reduces operative risk.</li>
                  <li>Pre-op Aspirin to continue; hold NSAIDs 5 days prior to admission.</li>
                </ul>
              </div>

              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-1.5 text-[11px]">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Pre-Travel Surgical Clearance Issued</span>
                </div>
                <p className="text-emerald-800">
                  Patient cleared for international commercial flight to Chennai (fit-to-fly certificate generated).
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-slate-600 text-[11px]">
                <strong className="text-slate-800 block">Baseline Vitals Telemetry:</strong>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>BP: <strong>126/78 mmHg</strong></div>
                  <div>Heart Rate: <strong>68 bpm (Sinus)</strong></div>
                  <div>SpO2: <strong>98% Room Air</strong></div>
                  <div>NEWS2 Score: <strong>0 (Normal)</strong></div>
                </div>
              </div>
            </div>
          ) : (
            /* Tab 2: In-Call Chat Messaging */
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {inCallMessages.map((msg, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex justify-between text-[10px] text-slate-400 font-semibold mb-0.5">
                      <span className="text-zinc-950 font-bold">{msg.sender}</span>
                      <span>{msg.time}</span>
                    </div>
                    <p className="text-slate-700 leading-snug">{msg.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="pt-2 border-t border-slate-100 flex gap-2">
                <input
                  type="text"
                  placeholder="Type message to Dr. Sharma..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-zinc-950 text-white hover:bg-zinc-800 transition"
                  aria-label="Send message"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
