import { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface VoiceActionButtonProps {
  enabled: boolean;
  onTranscript: (text: string) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceActionButton({ enabled, onTranscript }: VoiceActionButtonProps) {
  const [listening, setListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleVoiceCapture = () => {
    if (!enabled) {
      setStatusMessage('Voice input is disabled in Settings.');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };

    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setStatusMessage('Voice recognition unavailable in this browser. Use text input below.');
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setListening(true);
      setStatusMessage('Listening for fictional action...');

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onTranscript(transcript);
          setStatusMessage(`Captured: "${transcript}"`);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setStatusMessage('Microphone permission denied. Use text controls instead.');
        } else {
          setStatusMessage('Voice capture interrupted. Please type or try again.');
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
    } catch {
      setListening(false);
      setStatusMessage('Microphone access unavailable. Use text controls instead.');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleVoiceCapture}
        disabled={listening}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
          listening
            ? 'bg-red-600/20 border border-red-500/40 text-red-300'
            : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100'
        }`}
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-blue-400" />}
        {listening ? 'Listening...' : 'Voice Action'}
      </button>
      {statusMessage && (
        <span className="text-xs text-slate-400">{statusMessage}</span>
      )}
    </div>
  );
}
