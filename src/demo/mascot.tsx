import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SproutMascot } from '../ui/SproutMascot';
import type { MascotMood } from '../ui/SproutMascot';
import { shouldShowTargetReaction } from '../ui/mascot-reactions';
import './mascot.css';

const moods: { mood: MascotMood; name: string; caption: string }[] = [
  { mood: 'idle', name: 'Just here', caption: 'A little blink. A little company.' },
  { mood: 'wave', name: 'Hello, you', caption: 'A warm welcome, then back to calm.' },
  { mood: 'thinking', name: 'Big idea', caption: 'Quiet company while a reply takes shape.' },
  { mood: 'delighted', name: 'Nice to meet you', caption: 'A tiny hop for a first hello.' },
  { mood: 'sad', name: 'Little pout', caption: 'A tiny sigh, then back by your side.' },
  { mood: 'cheeky', name: 'Who, me?', caption: 'Big ideas. Suspiciously tiny arms.' },
  { mood: 'surprised', name: 'Oh! An idea', caption: 'That was a plot twist.' },
  { mood: 'paused', name: 'Taking a breather', caption: 'Observation is paused. Rest easy.' },
  { mood: 'unavailable', name: 'Still your buddy', caption: 'Estimates unavailable. Keeping you company.' },
];

function MascotStudio() {
  const [mood, setMood] = useState<MascotMood>('idle');
  const [dark, setDark] = useState(false);
  const [still, setStill] = useState(false);
  const [replay, setReplay] = useState(0);
  const [attempts, setAttempts] = useState(9);
  const [target, setTarget] = useState(3);
  const [reactions, setReactions] = useState(true);
  const [reacted, setReacted] = useState(false);
  const [reactionNote, setReactionNote] = useState('Try a completed demo response to see a personal-target reaction.');
  // Emotional reactions are brief. Never leave Sprout persistently sad.
  useEffect(() => {
    if (!['sad', 'cheeky', 'surprised'].includes(mood)) return;
    const timeout = window.setTimeout(() => setMood('idle'), 5000);
    return () => window.clearTimeout(timeout);
  }, [mood, replay]);
  function completeDemoResponse() {
    const next = attempts + 1;
    const show = shouldShowTargetReaction({ enabled: reactions, alreadyShown: reacted,
      responseCompleted: true, coverage: 'complete', previousWh: attempts * 0.3,
      nextWh: next * 0.3, personalTargetWh: target });
    setAttempts(next);
    if (show) {
      setReacted(true); setMood('sad'); setReplay(value => value + 1);
      setReactionNote('You reached your personal target. Keep going if your task needs it. Sprout settles in 5 seconds.');
    } else {
      setReactionNote(reacted ? 'Already acknowledged this session. No repeated nudges.' : 'Demo response complete. Your personal target is a preference, not a limit.');
    }
  }
  const current = moods.find(item => item.mood === mood)!;
  return <main className="studio" data-theme={dark ? 'dark' : 'light'}>
    <div className="studio__inner">
      <header><a href="#" className="wordmark" aria-label="Sprout mascot studio">sprout<span>✳</span></a>
        <span className="demo-label">MASCOT DEMO · NO ACTIVITY TRACKING</span>
        <button onClick={() => setDark(!dark)} aria-pressed={dark}> {dark ? 'Light' : 'Dark'} background</button>
      </header>
      <section className="intro"><p className="eyebrow">SMALL FRIEND. BIG IDEAS.</p>
        <h1>A little company<br />for your <em>curiosity.</em></h1>
        <p>Meet Sprout. A pocket-sized daydreamer with two leaves,<br className="desktop-break" /> rosy cheeks, and a soft spot for whatever you’re working on.</p>
      </section>
      <section className="stage" aria-label="Animated mascot preview">
        <span className="stage__note">a little awareness for every big idea</span>
        <div className="stage__character"><SproutMascot key={`${mood}-${replay}`} mood={mood} size={176} still={still} label={`Sprout: ${current.name}`} /></div>
        <div className="stage__caption"><h2>{current.name}</h2><p>{current.caption}</p></div>
        <div className="stage__footer"><span>01 / YOUR COMPOSER COMPANION</span><button onClick={() => setReplay(replay + 1)}>Replay animation ↗</button></div>
      </section>
      <div className="controls" aria-label="Choose a mascot state">{moods.map(item =>
        <button key={item.mood} onClick={() => { setMood(item.mood); setReplay(replay + 1); }} aria-pressed={mood === item.mood}>
          <SproutMascot mood={item.mood} size={36} still /><span>{item.name}</span>
        </button>)}</div>
      <div className="bottom-row"><p>Made to keep you company. Never to judge your work.</p>
        <label><input type="checkbox" checked={still} onChange={event => setStill(event.target.checked)} /> Still mode</label></div>
      <section className="emotion-demo" aria-labelledby="emotion-title">
        <div><p className="eyebrow">A LITTLE PERSONALITY · SIMULATED ENERGY</p><h2 id="emotion-title">A pout, never a guilt trip.</h2>
          <p>Sprout can notice a target you choose, give a little sigh, then return to its usual self.</p></div>
        <div className="emotion-demo__controls">
          <label><input type="checkbox" checked={reactions} onChange={event => { setReactions(event.target.checked); if (!event.target.checked && mood === 'sad') setMood('idle'); }} /> Personal-target reactions</label>
          <label>My demo target <input type="number" min="0.1" step="0.1" value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.target.valueAsNumber)} /> Wh</label>
          <p><strong>{(attempts * 0.3).toFixed(1)} Wh</strong> simulated today · 0.3 Wh per demo exchange</p>
          <div className="emotion-demo__buttons"><button onClick={completeDemoResponse}>Complete demo response</button>
            <button onClick={() => { setAttempts(9); setReacted(false); setMood('idle'); setReactionNote('Demo reset to 2.7 Wh. Choose a target, then complete a response.'); }}>Reset demo</button></div>
          <p className="reaction-note" role="status">{reactionNote}</p>
          <small>Demo only. No live tracking. One target reaction per demo session, after completion. The example 3 Wh target is not a recommended allowance.</small>
        </div>
      </section>
      <section className="in-context"><div><p className="eyebrow">TINY LOOKS GOOD, TOO.</p><h2>Room for your next big idea.</h2><p>A calm presence beside the composer. Energy and status stay in clear text.</p></div>
        <div className="composer"><span>What are we exploring today?</span><div className="composer__bottom"><span>＋</span><span className="companion"><SproutMascot mood={mood} still={still} size={40} /><span><strong>Sprout</strong><small>Demo · estimates unavailable</small></span></span><span className="send" aria-hidden="true">↑</span></div></div>
      </section>
      <footer>SPROUT / CHARACTER STUDY 001 <span>Local assets. No accounts. Just a little friend.</span></footer>
    </div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<MascotStudio />);
