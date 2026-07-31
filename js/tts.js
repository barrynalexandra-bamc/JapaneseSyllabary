// 發音模組：優先播放音檔（audioUrl），找不到則 fallback 使用瀏覽器 Web Speech API（ja-JP）
// 架構預留：未來只要在資料裡填入 audioUrl，就會自動優先播放真人錄音，不需要改程式碼。

let cachedJaVoice = null;
let voicesReady = false;

function loadVoices() {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve([]);
    const existing = speechSynthesis.getVoices();
    if (existing.length > 0) {
      voicesReady = true;
      return resolve(existing);
    }
    // iOS Safari 有時要等 voiceschanged 事件才會有語音清單
    const onChange = () => {
      voicesReady = true;
      speechSynthesis.removeEventListener("voiceschanged", onChange);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener("voiceschanged", onChange);
    // 保險逾時，避免某些瀏覽器永遠不觸發事件
    setTimeout(() => resolve(speechSynthesis.getVoices()), 500);
  });
}

async function pickJapaneseVoice() {
  if (cachedJaVoice) return cachedJaVoice;
  const voices = await loadVoices();
  cachedJaVoice =
    voices.find((v) => v.lang === "ja-JP") ||
    voices.find((v) => v.lang?.startsWith("ja")) ||
    null;
  return cachedJaVoice;
}

function speakWithTTS(text) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) {
      console.warn("此瀏覽器不支援語音合成");
      return resolve(false);
    }
    // iOS Safari 若在還有殘留發音時直接 cancel()+speak()，開頭常會被裁掉，
    // 所以只在真的還有東西在講/排隊時才 cancel。
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
    }
    speechSynthesis.resume(); // iOS 有時會卡在 paused 狀態

    pickJapaneseVoice().then((voice) => {
      // iOS Safari 有個已知 bug：cancel() 之後立刻 speak()，新語音的開頭會被吃掉、
      // 聽起來又短又怪。加一個很短的延遲讓語音引擎重置完成，可以大幅改善。
      setTimeout(() => {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "ja-JP";
        utter.rate = 0.72; // 假名多半只有 1 個音節，語速放慢一點聽起來才不會又急又短
        utter.pitch = 1;
        if (voice) utter.voice = voice;
        utter.onend = () => resolve(true);
        utter.onerror = () => resolve(false);
        speechSynthesis.speak(utter);
      }, 120);
    });
  });
}

function playAudioFile(url) {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.onended = () => resolve(true);
    audio.onerror = () => resolve(false);
    audio.play().catch(() => resolve(false));
  });
}

/**
 * 播放一段文字的發音。
 * @param {string} text 要唸出的日文文字
 * @param {{ audioUrl?: string|null }} opts
 */
export async function speak(text, opts = {}) {
  const { audioUrl } = opts;
  if (audioUrl) {
    const ok = await playAudioFile(audioUrl);
    if (ok) return;
    // 音檔播放失敗才 fallback 到 TTS
  }
  await speakWithTTS(text);
}

// 在 iOS Safari 上，語音合成必須在使用者手勢（點擊）的呼叫堆疊中才會確實有聲音。
// 這裡提供一個「解鎖」函式，在 App 第一次互動時呼叫一次即可。
let unlocked = false;
export function unlockAudio() {
  if (unlocked || !("speechSynthesis" in window)) return;
  unlocked = true;
  const utter = new SpeechSynthesisUtterance("");
  utter.volume = 0;
  speechSynthesis.speak(utter);
  loadVoices();
}
