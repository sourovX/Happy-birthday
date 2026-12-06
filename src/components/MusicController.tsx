import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { backgroundMusic } from '../config/birthdayConfig';
import { startRomanticLoop, stopRomanticLoop } from '../utils/soundEffects';

interface MusicControllerProps {
  /** Increments on the visitor's first pointer/keyboard interaction to unlock audio */
  interactionSignal: number;
  /** Adjusts contrast cleanly depending on whether the current scene is deep rose or cream */
  isDarkScene: boolean;
  /** Temporarily pauses background loop while the finale "Happy Birthday to You" song plays */
  pauseForFinale?: boolean;
  /** Optional callback notifying parent whether sound effects/music are unmuted */
  onSoundEnabledChange?: (enabled: boolean) => void;
}

export function MusicController({
  interactionSignal,
  isDarkScene,
  pauseForFinale = false,
  onSoundEnabledChange,
}: MusicControllerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const useSynthFallbackRef = useRef(false);
  const userMutedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Check if custom MP3 asset exists (with audio content-type); otherwise use soft built-in emotional waltz loop
  useEffect(() => {
    let cancelled = false;
    const baseUrl = import.meta.env.BASE_URL || '/';
    const cleanPath = backgroundMusic.replace(/^\/+/, '');
    const src = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}${cleanPath}`;

    const setupAudio = async () => {
      let hasValidAudioFile = false;
      try {
        const res = await fetch(src, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.toLowerCase().startsWith('audio/')) {
          hasValidAudioFile = true;
        }
      } catch {
        hasValidAudioFile = false;
      }

      if (cancelled) return;

      if (!hasValidAudioFile) {
        useSynthFallbackRef.current = true;
        return;
      }

      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = 0.42;
      audio.preload = 'auto';

      const handlePlay = () => setIsPlaying(true);
      const handlePause = () => setIsPlaying(false);
      const handleError = () => {
        useSynthFallbackRef.current = true;
        audioRef.current = null;
      };

      audio.addEventListener('play', handlePlay);
      audio.addEventListener('pause', handlePause);
      audio.addEventListener('error', handleError);
      audioRef.current = audio;
    };

    setupAudio();

    return () => {
      cancelled = true;
      stopRomanticLoop();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Start music automatically on first visitor interaction (unless muted or finale song is playing)
  useEffect(() => {
    if (interactionSignal <= 0 || userMutedRef.current) return;
    onSoundEnabledChange?.(true);

    if (pauseForFinale) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      stopRomanticLoop();
      setIsPlaying(true);
      return;
    }

    const audio = audioRef.current;
    if (audio && !useSynthFallbackRef.current) {
      if (audio.paused) {
        audio.play().catch(() => {
          useSynthFallbackRef.current = true;
          if (startRomanticLoop()) setIsPlaying(true);
        });
      }
      return;
    }

    if (startRomanticLoop()) {
      setIsPlaying(true);
    }
  }, [interactionSignal, pauseForFinale, onSoundEnabledChange]);

  const toggleMusic = async () => {
    if (isPlaying) {
      userMutedRef.current = true;
      onSoundEnabledChange?.(false);
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      stopRomanticLoop();
      setIsPlaying(false);
      return;
    }

    userMutedRef.current = false;
    onSoundEnabledChange?.(true);

    if (pauseForFinale) {
      setIsPlaying(true);
      return;
    }

    const audio = audioRef.current;
    if (audio && !useSynthFallbackRef.current) {
      try {
        await audio.play();
        setIsPlaying(true);
        return;
      } catch {
        useSynthFallbackRef.current = true;
      }
    }

    if (startRomanticLoop()) {
      setIsPlaying(true);
    }
  };

  const buttonTheme = isDarkScene
    ? 'bg-white/15 hover:bg-white/25 text-white border-white/30'
    : 'bg-white/80 hover:bg-white text-[#4a222d] border-[#d8b4be]/75 shadow-sm';

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-label={
        isPlaying
          ? 'Pause romantic background music'
          : 'Play romantic background music'
      }
      aria-pressed={isPlaying}
      data-testid="music-toggle"
      className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 min-h-[44px] px-4 py-2 rounded-full border backdrop-blur-md transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9184a] cursor-pointer whitespace-nowrap shrink-0 ${buttonTheme}`}
    >
      {isPlaying ? (
        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}

      <span className="text-xs font-medium tracking-wide">
        {isPlaying ? 'Music On' : 'Music Off'}
      </span>

      {/* Subtle animated equalizer indicator when playing */}
      {isPlaying && (
        <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
          <span className="w-[2px] h-full rounded-full bg-current origin-bottom animate-eq-1" />
          <span className="w-[2px] h-full rounded-full bg-current origin-bottom animate-eq-2" />
          <span className="w-[2px] h-full rounded-full bg-current origin-bottom animate-eq-3" />
        </span>
      )}
    </button>
  );
}
