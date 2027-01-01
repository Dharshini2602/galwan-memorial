const CHAPTER_SCRIPTS = {
  0: 'Galwan Valley. After May border standoffs near the strategic DS-DBO road and June 6 Corps Commander talks, an unremoved PLA observation post still stood on the Indian side near Patrolling Point 14.',
  1: 'The Verification Patrol. Honouring LAC protocols barring firearms, Colonel B. Santosh Babu of 16 Bihar walked up on foot with 35 soldiers in good faith to verify that the temporary post had been dismantled.',
  2: 'The Unremoved Post. Instead of familiar local troops, the patrol met unfamiliar PLA soldiers who refused to leave. A heated standoff turned physical as Indian troops dismantled the temporary tent.',
  3: 'Ambush in the Dark. As dusk fell into pitch darkness, reinforced troops struck from higher ridges with rocks and clubs. Not a single shot was fired. Colonel Santosh Babu was fatally struck leading from the front.',
  4: 'The Counterattack. Reinforced by troops of 3 Punjab Regiment, the men of 16 Bihar fought back across three brutal hand-to-hand clashes along sheer, narrow cliff ledges through the night.',
  5: 'Ice and Altitude. Above the freezing, fast-flowing glacial river at 14,000 feet, crumbling slopes gave way in the dark—where steep falls, extreme altitude, and hypothermia proved unforgiving.',
  6: 'Dawn and Turning Point. At first light both sides separated to recover the wounded and fallen. Ten surrounded Indian soldiers returned on June 18—marking a permanent shift in India’s border defence and rules of engagement.',
  7: 'Amar Jawan. Honouring Colonel B. Santosh Babu, Maha Vir Chakra, and the 20 Indian Army soldiers who gave their today for India’s tomorrow. Click any portrait on the wall to remember them.',
};

class GalwanVoiceover {
  constructor() {
    this.enabled = true;
    this.currentChapter = -1;
    this.audio = null;
    this.debounceTimer = null;
    this.listeners = new Set();
    this.isSpeaking = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.listeners.forEach((fn) =>
      fn({ enabled: this.enabled, isSpeaking: this.isSpeaking, chapter: this.currentChapter })
    );
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }

  setEnabled(next) {
    this.enabled = next;
    if (!next) {
      this.stop();
    } else if (this.currentChapter >= 0) {
      this.playChapter(this.currentChapter, true);
    }
    this.emit();
  }

  stop() {
    clearTimeout(this.debounceTimer);
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
    this.emit();
  }

  onScrollChapter(chapterIndex) {
    if (chapterIndex === this.currentChapter) return;
    this.currentChapter = chapterIndex;
    clearTimeout(this.debounceTimer);
    if (!this.enabled) {
      this.emit();
      return;
    }
    this.debounceTimer = setTimeout(() => {
      this.playChapter(chapterIndex, true);
    }, 320);
  }

  playChapter(chapterIndex, force = false) {
    if (!this.enabled && !force) return;
    this.currentChapter = chapterIndex;
    this.stop();

    const mp3Path = `/audio/ch${chapterIndex + 1}.mp3`;
    const testAudio = new Audio(mp3Path);
    this.audio = testAudio;

    testAudio.onplay = () => {
      this.isSpeaking = true;
      this.emit();
    };
    testAudio.onended = () => {
      this.isSpeaking = false;
      this.emit();
    };
    testAudio.onerror = () => {
      if (this.audio === testAudio) this.audio = null;
      this.speakFallback(chapterIndex);
    };

    testAudio.play().catch(() => {
      if (this.audio === testAudio) this.audio = null;
      this.speakFallback(chapterIndex);
    });
  }

  speakFallback(chapterIndex) {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const text = CHAPTER_SCRIPTS[chapterIndex];
    if (!text) return;

    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en-IN/i.test(v.lang)) ||
      voices.find((v) => /en-GB|en-US/i.test(v.lang)) ||
      null;
    if (preferred) utter.voice = preferred;
    utter.rate = 0.92;
    utter.pitch = 0.94;

    utter.onstart = () => {
      this.isSpeaking = true;
      this.emit();
    };
    utter.onend = () => {
      this.isSpeaking = false;
      this.emit();
    };
    utter.onerror = () => {
      this.isSpeaking = false;
      this.emit();
    };

    window.speechSynthesis.speak(utter);
  }
}

export const voiceover = new GalwanVoiceover();