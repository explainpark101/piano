import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Music, Keyboard, Volume2 } from 'lucide-react';

// 피아노 키 설정: 음계, 주파수, 키보드 매핑
const PIANO_KEYS = [
  { note: 'C', freq: 261.63, type: 'white', key: 'a' },
  { note: 'C#', freq: 277.18, type: 'black', key: 'w' },
  { note: 'D', freq: 293.66, type: 'white', key: 's' },
  { note: 'D#', freq: 311.13, type: 'black', key: 'e' },
  { note: 'E', freq: 329.63, type: 'white', key: 'd' },
  { note: 'F', freq: 349.23, type: 'white', key: 'f' },
  { note: 'F#', freq: 369.99, type: 'black', key: 't' },
  { note: 'G', freq: 392.00, type: 'white', key: 'g' },
  { note: 'G#', freq: 415.30, type: 'black', key: 'y' },
  { note: 'A', freq: 440.00, type: 'white', key: 'h' },
  { note: 'A#', freq: 466.16, type: 'black', key: 'u' },
  { note: 'B', freq: 493.88, type: 'white', key: 'j' },
  { note: 'C2', freq: 523.25, type: 'white', key: 'k' },
];

export default function App() {
  const [activeKeys, setActiveKeys] = useState(new Set());
  const [volume, setVolume] = useState(0.5);
  const audioCtx = useRef(null);
  const oscillators = useRef({});

  // Audio Context 초기화
  useEffect(() => {
    audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
    return () => {
      if (audioCtx.current) audioCtx.current.close();
    };
  }, []);

  // 소리 재생 함수
  const playNote = useCallback((note, freq) => {
    if (!audioCtx.current) return;
    
    // 이전에 연주 중인 동일 음이 있다면 중지
    stopNote(note);

    const osc = audioCtx.current.createOscillator();
    const gainNode = audioCtx.current.createGain();

    osc.type = 'triangle'; // 부드러운 소리를 위해 triangle 파형 사용
    osc.frequency.setValueAtTime(freq, audioCtx.current.currentTime);

    gainNode.gain.setValueAtTime(0, audioCtx.current.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, audioCtx.current.currentTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.current.currentTime + 1.5);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.current.destination);

    osc.start();
    
    oscillators.current[note] = { osc, gainNode };
    setActiveKeys(prev => new Set([...prev, note]));
  }, [volume]);

  // 소리 중지 함수
  const stopNote = useCallback((note) => {
    if (oscillators.current[note]) {
      const { osc, gainNode } = oscillators.current[note];
      const releaseTime = 0.1;
      
      gainNode.gain.cancelScheduledValues(audioCtx.current.currentTime);
      gainNode.gain.setValueAtTime(gainNode.gain.value, audioCtx.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.current.currentTime + releaseTime);
      
      setTimeout(() => {
        osc.stop();
        osc.disconnect();
        gainNode.disconnect();
      }, releaseTime * 1000);

      delete oscillators.current[note];
      setActiveKeys(prev => {
        const next = new Set(prev);
        next.delete(note);
        return next;
      });
    }
  }, []);

  // 키보드 이벤트 핸들러
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return;
      const pianoKey = PIANO_KEYS.find(pk => pk.key === e.key.toLowerCase());
      if (pianoKey) playNote(pianoKey.note, pianoKey.freq);
    };

    const handleKeyUp = (e) => {
      const pianoKey = PIANO_KEYS.find(pk => pk.key === e.key.toLowerCase());
      if (pianoKey) stopNote(pianoKey.note);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [playNote, stopNote]);

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-4xl w-full space-y-8">
        {/* 헤더 섹션 */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <Music className="text-blue-400 w-8 h-8" />
            <h1 className="text-4xl font-bold tracking-tight">React Piano</h1>
          </div>
          <p className="text-neutral-400">마우스로 클릭하거나 키보드(A-K, W-U)를 사용하여 연주하세요.</p>
        </div>

        {/* 컨트롤 패널 */}
        <div className="bg-neutral-800 p-6 rounded-2xl shadow-2xl flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Volume2 className="text-neutral-400" />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.1" 
              value={volume} 
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-32 h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <span className="text-sm font-mono w-8">{Math.round(volume * 100)}%</span>
          </div>
          
          <div className="flex items-center gap-2 text-xs text-neutral-500 bg-neutral-900/50 px-3 py-2 rounded-full border border-neutral-700">
            <Keyboard size={14} />
            <span>키보드 매핑 활성화됨</span>
          </div>
        </div>

        {/* 피아노 건반 영역 */}
        <div className="relative flex justify-center h-64 md:h-80 select-none overflow-x-auto pb-4">
          <div className="flex relative bg-black p-2 rounded-xl shadow-inner border-t-8 border-neutral-800">
            {PIANO_KEYS.map((key) => (
              <div
                key={key.note}
                onMouseDown={() => playNote(key.note, key.freq)}
                onMouseUp={() => stopNote(key.note)}
                onMouseLeave={() => stopNote(key.note)}
                onTouchStart={(e) => { e.preventDefault(); playNote(key.note, key.freq); }}
                onTouchEnd={(e) => { e.preventDefault(); stopNote(key.note); }}
                className={`
                  relative transition-all duration-75 cursor-pointer flex flex-col justify-end items-center pb-4
                  ${key.type === 'white' 
                    ? `w-12 md:w-16 h-full bg-white text-black border border-neutral-300 rounded-b-md z-10
                       ${activeKeys.has(key.note) ? 'bg-neutral-200 translate-y-1 shadow-inner' : 'hover:bg-neutral-100 shadow-md'}` 
                    : `w-8 md:w-10 h-3/5 bg-neutral-800 text-white -mx-4 md:-mx-5 z-20 rounded-b-sm border-x border-b border-black
                       ${activeKeys.has(key.note) ? 'bg-neutral-700 translate-y-1' : 'hover:bg-neutral-700 shadow-xl'}`
                  }
                `}
              >
                <span className={`text-[10px] md:text-xs font-bold uppercase ${key.type === 'white' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {key.key}
                </span>
                <span className={`text-[8px] md:text-[10px] ${key.type === 'white' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                  {key.note}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 도움말 안내 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
          {['A, S, D, F...', 'W, E, T, Y...', 'Touch Support', 'Web Audio'].map((text, i) => (
            <div key={i} className="bg-neutral-800/30 border border-neutral-800 p-3 rounded-lg text-center text-xs text-neutral-500">
              {text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}