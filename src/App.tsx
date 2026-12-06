import { useCallback, useEffect, useState } from 'react';
import { BowScene } from './components/BowScene';
import { CelebrationScene } from './components/CelebrationScene';
import { ExperienceScene } from './components/ExperienceScene';
import { TreeScene } from './components/TreeScene';
import { LetterSection } from './components/LetterSection';
import { MusicController } from './components/MusicController';
import { SecretPasswordScene } from './components/SecretPasswordScene';
import { SecretLetterScene } from './components/SecretLetterScene';
import { stopHappyBirthdaySong } from './utils/soundEffects';

export type SurpriseScene =
  | 'bow'
  | 'celebration'
  | 'experience'
  | 'tree'
  | 'letter'
  | 'secret-password'
  | 'secret-letter';

function getInitialScene(): SurpriseScene {
  if (typeof window === 'undefined') return 'bow';
  const params = new URLSearchParams(window.location.search);
  const sceneParam = params.get('scene');
  if (
    sceneParam === 'bow' ||
    sceneParam === 'celebration' ||
    sceneParam === 'experience' ||
    sceneParam === 'tree' ||
    sceneParam === 'letter' ||
    sceneParam === 'secret-password'
  ) {
    return sceneParam;
  }
  if (params.get('autostart') === '1') {
    return 'tree';
  }
  return 'bow';
}

export default function App() {
  const [scene, setScene] = useState<SurpriseScene>(getInitialScene);
  const [runKey, setRunKey] = useState(0);
  const [interactionSignal, setInteractionSignal] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFinaleSongPlaying, setIsFinaleSongPlaying] = useState(false);
  const [isSecretUnlocked, setIsSecretUnlocked] = useState(false);
  const [isSecretCakeFinished, setIsSecretCakeFinished] = useState(false);

  const registerFirstInteraction = useCallback(() => {
    setInteractionSignal((prev) => (prev === 0 ? 1 : prev));
  }, []);

  useEffect(() => {
    document.body.dataset.scene = scene;
    window.scrollTo(0, 0);
    if (scene !== 'experience') {
      stopHappyBirthdaySong();
      setIsFinaleSongPlaying(false);
    }
  }, [scene]);

  const handleHeartHit = useCallback(() => {
    setScene('celebration');
  }, []);

  // After HAPPY BIRTHDAY ROJONI & heart swipe -> automatically launch original Love Tree animation
  const handleCelebrationDone = useCallback(() => {
    setScene('tree');
  }, []);

  const handleOpenLetter = useCallback(() => {
    stopHappyBirthdaySong();
    setIsFinaleSongPlaying(false);
    setScene('letter');
  }, []);

  const handleOpenSecretPassword = useCallback(() => {
    stopHappyBirthdaySong();
    setIsFinaleSongPlaying(false);
    setIsSecretUnlocked(false);
    setIsSecretCakeFinished(false);
    setRunKey((k) => k + 1);
    setScene('secret-password');
  }, []);

  const handlePasswordUnlocked = useCallback(() => {
    setIsSecretUnlocked(true);
    setIsSecretCakeFinished(false);
  }, []);

  const handleContinueFromPasswordToCake = useCallback(() => {
    setRunKey((k) => k + 1);
    setScene('experience');
  }, []);

  // Direct "Continue to Birthday Cake" from Letter preserves original cake flow without bypassing secret gate
  const handleGoToCake = useCallback(() => {
    setIsSecretUnlocked(false);
    setIsSecretCakeFinished(false);
    setRunKey((k) => k + 1);
    setScene('experience');
  }, []);

  const handleSecretCakeFinished = useCallback(() => {
    setIsSecretCakeFinished(true);
  }, []);

  const handleOpenSecretMessage = useCallback(() => {
    if (!isSecretUnlocked || !isSecretCakeFinished) {
      setScene('secret-password');
      return;
    }
    stopHappyBirthdaySong();
    setIsFinaleSongPlaying(false);
    setRunKey((k) => k + 1);
    setScene('secret-letter');
  }, [isSecretUnlocked, isSecretCakeFinished]);

  const handleBackToTree = useCallback(() => {
    stopHappyBirthdaySong();
    setIsFinaleSongPlaying(false);
    setRunKey((k) => k + 1);
    setScene('tree');
  }, []);

  const handleReplay = useCallback(() => {
    stopHappyBirthdaySong();
    setIsFinaleSongPlaying(false);
    setIsSecretUnlocked(false);
    setIsSecretCakeFinished(false);
    setRunKey((k) => k + 1);
    setScene('bow');
  }, []);

  return (
    <main className="relative w-full min-h-[100dvh] overflow-x-hidden bg-[#faf5f0]">
      <MusicController
        interactionSignal={interactionSignal}
        isDarkScene={scene === 'celebration'}
        pauseForFinale={isFinaleSongPlaying}
        onSoundEnabledChange={setSoundEnabled}
      />

      {scene === 'bow' && (
        <BowScene
          key={`bow-${runKey}`}
          onFirstInteraction={registerFirstInteraction}
          onHeartHit={handleHeartHit}
          soundEnabled={soundEnabled}
        />
      )}

      {scene === 'celebration' && (
        <CelebrationScene
          key={`celebration-${runKey}`}
          onComplete={handleCelebrationDone}
          soundEnabled={soundEnabled}
        />
      )}

      {scene === 'tree' && (
        <TreeScene
          key={`tree-${runKey}`}
          onOpenLetter={handleOpenLetter}
          onReplay={handleReplay}
        />
      )}

      {scene === 'letter' && (
        <LetterSection
          key={`letter-${runKey}`}
          onGoToCake={handleGoToCake}
          onOpenSecretLetter={handleOpenSecretPassword}
          onBackToTree={handleBackToTree}
          onReplay={handleReplay}
          soundEnabled={soundEnabled}
        />
      )}

      {scene === 'secret-password' && (
        <SecretPasswordScene
          key={`secret-password-${runKey}`}
          onBackToLetter={handleOpenLetter}
          onUnlockSuccess={handlePasswordUnlocked}
          onContinueToCake={handleContinueFromPasswordToCake}
          soundEnabled={soundEnabled}
        />
      )}

      {scene === 'experience' && (
        <ExperienceScene
          key={`experience-${runKey}`}
          onFirstInteraction={registerFirstInteraction}
          onFinaleSongChange={setIsFinaleSongPlaying}
          onBackToLetter={handleOpenLetter}
          onViewTree={handleBackToTree}
          onReplay={handleReplay}
          soundEnabled={soundEnabled}
          secretUnlocked={isSecretUnlocked}
          onSecretCakeFinished={handleSecretCakeFinished}
          onOpenSecretMessage={handleOpenSecretMessage}
        />
      )}

      {scene === 'secret-letter' &&
        (isSecretUnlocked && isSecretCakeFinished ? (
          <SecretLetterScene
            key={`secret-letter-${runKey}`}
            onBackToLetter={handleOpenLetter}
            onBackToTree={handleBackToTree}
            onReplay={handleReplay}
            soundEnabled={soundEnabled}
          />
        ) : (
          <SecretPasswordScene
            key={`secret-password-guard-${runKey}`}
            onBackToLetter={handleOpenLetter}
            onUnlockSuccess={handlePasswordUnlocked}
            onContinueToCake={handleContinueFromPasswordToCake}
            soundEnabled={soundEnabled}
          />
        ))}
    </main>
  );
}
