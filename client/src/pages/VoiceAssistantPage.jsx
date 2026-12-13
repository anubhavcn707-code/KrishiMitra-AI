import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Volume2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Upload,
  Edit3,
} from 'lucide-react';
import SoundWaveVisualizer from '../components/SoundWaveVisualizer';
import StructuredReportCard from '../components/StructuredReportCard';
import { WavVoiceRecorder } from '../utils/audioRecorder';
import {
  VOICE_INPUT_MODES,
  TIMBRE_VOICES,
  getUiText,
} from '../utils/i18n';
import {
  processVoiceAudio,
  understandTextTurn,
  synthesizeTtsAudio,
  createCropReport,
} from '../services/api';

const INITIAL_DRAFT = {
  crop: null,
  sowingDate: null,
  growthStage: null,
  symptoms: [],
  affectedArea: null,
  duration: null,
  language: 'hi-IN',
  riskLevel: 'NORMAL',
  escalationRequired: false,
  escalationReason: null,
  escalationGuideline: null,
  escalationTimestamp: null,
  confirmationStatus: 'DRAFT',
};

export default function VoiceAssistantPage({
  language,
  farmerProfile,
  serviceStatus,
  onReportSubmitted,
}) {
  const t = getUiText(language);

  const [voiceLanguage, setVoiceLanguage] = useState('indic-auto');
  const [ttsVoice, setTtsVoice] = useState(farmerProfile?.preferredVoice || 'Shivani');
  const [pushToTalkMode, setPushToTalkMode] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [waveLevels, setWaveLevels] = useState([]);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [lastAudioUrl, setLastAudioUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [reportDraft, setReportDraft] = useState({ ...INITIAL_DRAFT });
  const [missingFields, setMissingFields] = useState([
    'crop',
    'sowingDate',
    'growthStage',
    'symptoms',
    'affectedArea',
    'duration',
  ]);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [recentlyCorrectedField, setRecentlyCorrectedField] = useState(null);
  const [typedInput, setTypedInput] = useState('');

  const recorderRef = useRef(null);
  const audioElRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (lastAudioUrl) URL.revokeObjectURL(lastAudioUrl);
    };
  }, [lastAudioUrl]);

  const playAudioBlob = async (blob) => {
    try {
      if (lastAudioUrl) {
        URL.revokeObjectURL(lastAudioUrl);
      }
      const url = URL.createObjectURL(blob);
      setLastAudioUrl(url);
      if (audioElRef.current) {
        audioElRef.current.src = url;
        setIsSpeaking(true);
        await audioElRef.current.play();
      }
    } catch {
      setIsSpeaking(false);
    }
  };

  const speakWithTimbre = async (text, targetLang) => {
    if (!text) return;
    try {
      const audioBlob = await synthesizeTtsAudio({
        text,
        language: targetLang || reportDraft.language || 'hi-IN',
        voice: ttsVoice,
      });
      await playAudioBlob(audioBlob);
    } catch (err) {
      setErrorMsg((prev) => prev || `Voice playback unavailable: ${err.message}`);
    }
  };

  const handleTurnResult = async (farmerText, result) => {
    setLiveTranscript(farmerText);
    setAiResponse(result.assistantReply);
    setReportDraft((prev) => ({
      ...prev,
      ...result.report,
    }));
    setMissingFields(result.missingFields || []);
    setRecentlyCorrectedField(result.correctionApplied?.field || null);

    const updatedHistory = [
      ...conversationHistory,
      {
        speaker: 'farmer',
        text: farmerText,
        language: result.report?.language || voiceLanguage,
        timestamp: new Date().toISOString(),
      },
      {
        speaker: 'assistant',
        text: result.assistantReply,
        language: result.report?.language || voiceLanguage,
        timestamp: new Date().toISOString(),
      },
    ];
    setConversationHistory(updatedHistory);

    // Speak response via Gnani Timbre v3.0
    await speakWithTimbre(result.assistantReply, result.report?.language);

    // If farmer confirmed via voice, auto-submit report if MongoDB is connected
    if (result.farmerConfirmed && result.report?.crop) {
      await handleConfirmSubmit(result.report, updatedHistory);
    }
  };

  const startRecording = async () => {
    if (isRecording || isProcessing) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const recorder = new WavVoiceRecorder({
        onLevels: (bars) => setWaveLevels(bars),
      });
      recorderRef.current = recorder;
      await recorder.start();
      setIsRecording(true);
    } catch (err) {
      setErrorMsg(err.message || 'Could not access microphone.');
    }
  };

  const stopRecording = async () => {
    if (!isRecording || !recorderRef.current) return;
    setIsRecording(false);
    setIsProcessing(true);
    setErrorMsg('');

    try {
      const wavBlob = await recorderRef.current.stop();
      if (!wavBlob || wavBlob.size < 1000) {
        throw new Error('Recording was too short. Please hold or tap and speak clearly.');
      }

      const result = await processVoiceAudio({
        audioBlob: wavBlob,
        languageCode: voiceLanguage,
        currentDraft: reportDraft,
        conversationHistory,
      });

      await handleTurnResult(result.stt?.transcript || '', result);
    } catch (err) {
      setErrorMsg(err.message || 'Voice processing failed.');
    } finally {
      setIsProcessing(false);
      setWaveLevels([]);
    }
  };

  const handleUploadAudioFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await processVoiceAudio({
        audioBlob: file,
        languageCode: voiceLanguage,
        currentDraft: reportDraft,
        conversationHistory,
      });
      await handleTurnResult(result.stt?.transcript || '', result);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to process audio file.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const handleSendTypedTurn = async (e) => {
    e.preventDefault();
    if (!typedInput.trim() || isProcessing) return;
    const text = typedInput.trim();
    setTypedInput('');
    setIsProcessing(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const result = await understandTextTurn({
        transcript: text,
        currentDraft: reportDraft,
        conversationHistory,
        preferredLanguage: voiceLanguage,
      });
      await handleTurnResult(text, result);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to process message.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReplayAudio = async () => {
    if (lastAudioUrl && audioElRef.current) {
      try {
        audioElRef.current.currentTime = 0;
        setIsSpeaking(true);
        await audioElRef.current.play();
        return;
      } catch {
        // Fallback to re-synthesizing
      }
    }
    if (aiResponse) {
      await speakWithTimbre(aiResponse, reportDraft.language);
    }
  };

  const handleConfirmSubmit = async (draftOverride = null, historyOverride = null) => {
    const targetDraft = draftOverride || reportDraft;
    const targetHistory = historyOverride || conversationHistory;

    if (!targetDraft.crop && (!targetDraft.symptoms || targetDraft.symptoms.length === 0)) {
      setErrorMsg('Please speak about your crop or symptoms before submitting the report.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await createCropReport({
        ...targetDraft,
        confirmationStatus: 'CONFIRMED',
        farmerName: farmerProfile?.farmerName || 'Anonymous Farmer',
        village: farmerProfile?.village || null,
        district: farmerProfile?.district || null,
        state: farmerProfile?.state || 'Odisha',
        transcriptHistory: targetHistory,
      });

      setReportDraft(res.report);
      setSuccessMsg(
        `Report ${res.report.reportId} saved successfully!${
          res.report.escalationRequired
            ? ' HIGH PRIORITY ESCALATION recorded — please contact your local Agriculture Officer immediately.'
            : ''
        }`
      );
      if (onReportSubmitted) onReportSubmitted(res.report);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save report to database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSession = () => {
    setReportDraft({ ...INITIAL_DRAFT });
    setMissingFields([
      'crop',
      'sowingDate',
      'growthStage',
      'symptoms',
      'affectedArea',
      'duration',
    ]);
    setConversationHistory([]);
    setLiveTranscript('');
    setAiResponse('');
    setRecentlyCorrectedField(null);
    setErrorMsg('');
    setSuccessMsg('');
  };

  return (
    <div className="space-y-6">
      <audio
        ref={audioElRef}
        onEnded={() => setIsSpeaking(false)}
        onPause={() => setIsSpeaking(false)}
        className="hidden"
      />

      {/* Gnani Configuration Warning (only shown when key is missing) */}
      {serviceStatus && !serviceStatus.gnaniConfigured && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Gnani API Key Not Configured Yet</p>
            <p className="text-xs mt-1">
              Add <code className="font-mono">GNANI_API_KEY</code> in{' '}
              <code className="font-mono">server/.env</code> and restart the backend server to run live
              Gnani Prisma v3.0 (STT), Evon v3.5 (LLM), and Timbre v3.0 (TTS) processing.
            </p>
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#14532D] dark:text-[#F0FDF4]">
            {t.voice.title}
          </h2>
          <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70 mt-0.5">
            {t.voice.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Voice input language"
            value={voiceLanguage}
            onChange={(e) => setVoiceLanguage(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] text-[#172B1F] dark:text-[#F0FDF4]"
          >
            {VOICE_INPUT_MODES.map((m) => (
              <option key={m.code} value={m.code}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Timbre TTS voice"
            value={ttsVoice}
            onChange={(e) => setTtsVoice(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] text-[#172B1F] dark:text-[#F0FDF4]"
          >
            {TIMBRE_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                Voice: {v.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] hover:border-[#22C55E] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.voice.clearSessionBtn}
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid: Voice Console + Structured Report */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Voice Interaction Console */}
        <div className="xl:col-span-6 space-y-5">
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 flex flex-col items-center text-center">
            {/* Mode Switch: Tap Start/Stop vs Push-to-Talk */}
            <div className="inline-flex rounded-xl p-1 bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] mb-6">
              <button
                type="button"
                onClick={() => setPushToTalkMode(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  !pushToTalkMode
                    ? 'bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#07140D]'
                    : 'text-[#172B1F]/70 dark:text-[#F0FDF4]/70'
                }`}
              >
                Start / Stop
              </button>
              <button
                type="button"
                onClick={() => setPushToTalkMode(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  pushToTalkMode
                    ? 'bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#07140D]'
                    : 'text-[#172B1F]/70 dark:text-[#F0FDF4]/70'
                }`}
              >
                Push-to-Talk
              </button>
            </div>

            {/* Large Touch-Friendly Microphone Button */}
            {pushToTalkMode ? (
              <button
                type="button"
                disabled={isProcessing}
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onMouseLeave={() => isRecording && stopRecording()}
                onTouchStart={(e) => {
                  e.preventDefault();
                  startRecording();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  stopRecording();
                }}
                aria-label={t.voice.holdToTalk}
                className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center gap-1 font-bold select-none cursor-pointer shadow-md ${
                  isRecording
                    ? 'bg-red-600 text-white scale-105 ring-8 ring-red-500/25'
                    : isProcessing
                    ? 'bg-[#166534]/50 text-white cursor-wait'
                    : 'bg-[#14532D] hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#07140D] text-white'
                }`}
              >
                {isProcessing ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : (
                  <Mic className="w-10 h-10" />
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={isRecording ? stopRecording : startRecording}
                aria-label={isRecording ? t.voice.stopRecording : t.voice.startRecording}
                className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center gap-1 font-bold select-none cursor-pointer shadow-md ${
                  isRecording
                    ? 'bg-red-600 text-white ring-8 ring-red-500/25'
                    : isProcessing
                    ? 'bg-[#166534]/50 text-white cursor-wait'
                    : 'bg-[#14532D] hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#07140D] text-white'
                }`}
              >
                {isProcessing ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-9 h-9 fill-current" />
                ) : (
                  <Mic className="w-10 h-10" />
                )}
              </button>
            )}

            {/* Recording Status & Sound Waves */}
            <div className="mt-4 w-full">
              <div className="flex items-center justify-center gap-2 text-sm font-semibold">
                {isRecording && (
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                )}
                <span
                  className={
                    isRecording
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-[#14532D] dark:text-[#22C55E]'
                  }
                >
                  {isProcessing
                    ? t.voice.processing
                    : isRecording
                    ? t.voice.listening
                    : pushToTalkMode
                    ? t.voice.holdToTalk
                    : t.voice.startRecording}
                </span>
              </div>

              <SoundWaveVisualizer
                isRecording={isRecording}
                isSpeaking={isSpeaking}
                levels={waveLevels}
              />
            </div>

            {/* Action Bar: Replay AI Response + Upload Audio Clip */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={!aiResponse || isProcessing}
                onClick={handleReplayAudio}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] bg-[#F5F9F6] dark:bg-[#0D2115] disabled:opacity-40 cursor-pointer hover:border-[#22C55E]"
              >
                <Volume2 className="w-4 h-4 text-[#14532D] dark:text-[#22C55E]" />
                {t.voice.replayBtn}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleUploadAudioFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] bg-[#F5F9F6] dark:bg-[#0D2115] disabled:opacity-40 cursor-pointer hover:border-[#22C55E]"
              >
                <Upload className="w-4 h-4 text-[#14532D] dark:text-[#22C55E]" />
                Upload Audio
              </button>
            </div>
          </div>

          {/* Live Transcript & AI Response Cards */}
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#166534] dark:text-[#22C55E] mb-1.5">
                Live Speech Transcript (Prisma v3.0)
              </p>
              <div className="p-3.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] min-h-[56px] text-sm">
                {liveTranscript || (
                  <span className="text-[#172B1F]/50 dark:text-[#F0FDF4]/50">
                    Example: &ldquo;Mere dhan ke fasal mein pichle teen hafte se patte peele ho rahe hain aur do acre area affected hai.&rdquo;
                  </span>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#166534] dark:text-[#22C55E] mb-1.5">
                AI Assistant Response (Evon v3.5 + Timbre v3.0)
              </p>
              <div className="p-3.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] min-h-[64px] text-sm font-medium">
                {aiResponse || (
                  <span className="text-[#172B1F]/50 dark:text-[#F0FDF4]/50 font-normal">
                    KrishiMitra AI response will appear and play automatically here.
                  </span>
                )}
              </div>
            </div>

            {/* Optional Fallback Text / Correction Input */}
            <form onSubmit={handleSendTypedTurn} className="flex gap-2">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type or test a voice phrase / correction (e.g. 'No, five acres')"
                className="flex-1 px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
              <button
                type="submit"
                disabled={isProcessing || !typedInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] font-semibold text-sm disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>

            {/* Voice Correction Tip */}
            <div className="p-3 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] text-xs flex items-start gap-2">
              <Edit3 className="w-4 h-4 text-[#14532D] dark:text-[#22C55E] shrink-0 mt-0.5" />
              <span>
                <strong>Voice Correction:</strong> Say <em>&ldquo;No, five acres&rdquo;</em> or{' '}
                <em>&ldquo;Nahi, paanch acre&rdquo;</em> to update a single detail while keeping everything else intact.
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E] text-[#14532D] dark:text-[#F0FDF4] text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#22C55E]" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Right: Real-Time Structured Report & Confirmation */}
        <div className="xl:col-span-6 space-y-4">
          <StructuredReportCard
            report={reportDraft}
            missingFields={missingFields}
            recentlyCorrectedField={recentlyCorrectedField}
          />

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={isSubmitting || isProcessing}
              onClick={() => handleConfirmSubmit()}
              className="flex-1 py-4 px-6 rounded-2xl bg-[#14532D] hover:bg-[#166534] dark:bg-[#22C55E] dark:hover:bg-[#22C55E]/90 text-white dark:text-[#07140D] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
              {t.voice.submitReportBtn}
            </button>

            <button
              type="button"
              disabled={isRecording || isProcessing}
              onClick={startRecording}
              className="py-4 px-5 rounded-2xl border border-[#14532D] dark:border-[#22C55E] text-[#14532D] dark:text-[#22C55E] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F5F9F6] dark:hover:bg-[#12291B]"
            >
              <Mic className="w-4 h-4" />
              {t.voice.correctByVoiceBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
