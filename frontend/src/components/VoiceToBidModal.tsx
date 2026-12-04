import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Square, Trash2, Sparkles, Send, X, AlertCircle, CheckCircle2, Play } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import type { SupportedLanguage } from '../types';

interface VoiceToBidModalProps {
  gigId: number;
  gigTitle: string;
  defaultBudget: number;
  isOpen: boolean;
  onClose: () => void;
  onBidSubmitted: () => void;
}

export function VoiceToBidModal({
  gigId,
  gigTitle,
  defaultBudget,
  isOpen,
  onClose,
  onBidSubmitted,
}: VoiceToBidModalProps) {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<SupportedLanguage>('bn');
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioAssetId, setAudioAssetId] = useState<number | null>(null);
  const [fallbackHint, setFallbackHint] = useState('');

  const [transcript, setTranscript] = useState('');
  const [proposalText, setProposalText] = useState('');
  const [translatedProposal, setTranslatedProposal] = useState('');
  const [proposedBudgetInr, setProposedBudgetInr] = useState(defaultBudget);
  const [deliveryDays, setDeliveryDays] = useState(7);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const animRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const stopStreams = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopStreams();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const drawWaveform = (analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      animRef.current = requestAnimationFrame(renderFrame);
      analyser.getByteFrequencyData(dataArray);
      ctx.fillStyle = '#F9F5EB';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.2;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = Math.max(4, (dataArray[i] / 255) * canvas.height * 0.85);
        ctx.fillStyle = i % 2 === 0 ? '#EA580C' : '#047857';
        ctx.fillRect(x, (canvas.height - barHeight) / 2, barWidth - 1, barHeight);
        x += barWidth + 1;
        if (x > canvas.width) break;
      }
    };
    renderFrame();
  };

  const startRecording = async () => {
    setError(null);
    setDemoNotice(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      drawWaveform(analyser);

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stopStreams();
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setSeconds(0);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= 90) {
            stopRecording();
            return 90;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError(
        'Microphone permission denied or no microphone detected. You can type your spoken statement below to test Voice-to-Bid AI.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) window.clearInterval(timerRef.current);
  };

  const deleteRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setAudioAssetId(null);
    setSeconds(0);
    setTranscript('');
    setProposalText('');
    setTranslatedProposal('');
  };

  const handleTranscribeAndDraft = async () => {
    setError(null);
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('language', language);
      if (seconds > 0) formData.append('durationSeconds', String(seconds));
      if (fallbackHint.trim()) formData.append('fallbackTextHint', fallbackHint.trim());
      if (audioBlob) {
        formData.append('audio', audioBlob, 'voice-bid.webm');
      }

      const transRes = await api.post('/ai/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const tData = transRes.data.data;
      setTranscript(tData.transcript);
      if (tData.audioAssetId) setAudioAssetId(tData.audioAssetId);
      if (tData.isDemoMode && tData.notice) setDemoNotice(tData.notice);

      const propRes = await api.post('/ai/generate-proposal', {
        transcript: tData.transcript,
        inputLanguage: language,
        targetLanguage: 'en',
        gigId,
        gigTitle,
      });

      const pData = propRes.data.data;
      setProposalText(pData.proposalText);
      setTranslatedProposal(pData.translatedProposal);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to process voice recording.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await api.post(`/gigs/${gigId}/bids`, {
        proposedBudgetInr: Number(proposedBudgetInr),
        deliveryDays: Number(deliveryDays),
        proposalText: proposalText.trim(),
        originalTranscript: transcript.trim() || undefined,
        translatedProposal: translatedProposal.trim() || undefined,
        inputLanguage: language,
        isVoiceBid: true,
        audioAssetId,
      });
      setSuccessMsg('Voice proposal submitted successfully!');
      onBidSubmitted();
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit bid.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#EFE7D6] bg-[#FFFDF7] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EFE7D6] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C]/10 px-3 py-1 text-xs font-bold text-[#EA580C]">
              <Mic className="h-3.5 w-3.5" /> Voice-to-Bid AI
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[#17211C]">{t('voice.title')}</h2>
            <p className="text-xs text-[#4A5A52]">Applying for: {gigTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#4A5A52] hover:bg-[#F9F5EB]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {demoNotice && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D4A72C]/50 bg-[#D4A72C]/10 p-3 text-xs text-[#17211C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <span>{demoNotice}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {successMsg}
            </div>
          )}

          {/* Language Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-bold text-[#17211C]">{t('voice.selectLang')}</label>
            <div className="flex gap-2">
              {(['bn', 'hi', 'en'] as SupportedLanguage[]).map((langCode) => (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => setLanguage(langCode)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    language === langCode
                      ? 'bg-[#047857] text-white'
                      : 'border border-[#E7D7B9] bg-white text-[#17211C]'
                  }`}
                >
                  {langCode === 'bn' ? 'বাংলা' : langCode === 'hi' ? 'हिन्दी' : 'English'}
                </button>
              ))}
            </div>
          </div>

          {/* Recorder Box */}
          <div className="rounded-xl border border-[#EFE7D6] bg-white p-4">
            <canvas
              ref={canvasRef}
              width={560}
              height={64}
              className="mb-3 h-16 w-full rounded-lg border border-[#F3ECE0] bg-[#F9F5EB]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#C2410C] cursor-pointer"
                  >
                    <Mic className="h-4 w-4" /> {t('voice.startRecording')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white animate-pulse cursor-pointer"
                  >
                    <Square className="h-4 w-4" /> {t('voice.stopRecording')}
                  </button>
                )}

                {audioUrl && (
                  <button
                    type="button"
                    onClick={deleteRecording}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>

              <div className="text-right">
                <p className="font-mono text-sm font-bold text-[#17211C]">
                  {String(Math.floor(seconds / 60)).padStart(2, '0')}:
                  {String(seconds % 60).padStart(2, '0')} / 01:30
                </p>
                <p className="text-[11px] text-[#4A5A52]">{t('voice.maxDuration')}</p>
              </div>
            </div>

            {audioUrl && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#F9F5EB] p-2">
                <Play className="h-4 w-4 text-[#047857]" />
                <audio controls src={audioUrl} className="h-8 w-full" />
              </div>
            )}

            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-semibold text-[#4A5A52]">
                {t('voice.fallbackHintLabel')}
              </label>
              <input
                type="text"
                value={fallbackHint}
                onChange={(e) => setFallbackHint(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'যেমন: আমি বাঁকুড়ার কারিগর, ৬ বছরের অভিজ্ঞতা আছে...'
                    : language === 'hi'
                      ? 'जैसे: मैं वाराणसी से हूँ और समय पर काम पूरा कर सकता हूँ...'
                      : 'e.g. I live nearby and can deliver within 5 days...'
                }
                className="w-full rounded-lg border border-[#E7D7B9] px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleTranscribeAndDraft}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              {isProcessing ? 'Processing Voice & Drafting...' : t('voice.transcribeBtn')}
            </button>
          </div>

          {/* Editable Proposal Form */}
          <form onSubmit={handleSubmitBid} className="space-y-3">
            {transcript && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#17211C]">
                  {t('voice.transcriptLabel')}
                </label>
                <textarea
                  rows={2}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-[#F9F5EB] p-3 text-xs text-[#17211C]"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#17211C]">
                {t('voice.proposalLabel')} *
              </label>
              <textarea
                rows={4}
                required
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder="Your generated or manually edited proposal appears here..."
                className="w-full rounded-xl border border-[#E7D7B9] bg-white p-3 text-sm text-[#17211C] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#17211C]">
                  Proposed Budget (₹ INR) *
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={proposedBudgetInr}
                  onChange={(e) => setProposedBudgetInr(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#17211C]">
                  Delivery Timeline (Days) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E7D7B9] px-4 py-2.5 text-xs font-bold text-[#17211C]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || proposalText.trim().length < 10}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Submitting...' : t('voice.submitBid')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
