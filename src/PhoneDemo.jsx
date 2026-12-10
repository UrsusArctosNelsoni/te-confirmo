import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpLeft, BatteryFull, Camera, CheckCheck, Check, ChevronLeft, Flower2, Mic, Pause, Play, Plus, RotateCcw, Signal, Sticker, Wifi } from 'lucide-react';
import './phone-demo.css';

const delays = [3700, 550, 750, 1750, 550, 750];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Bubble({ children, outgoing = false }) {
  return <div className={'pd-bubble' + (outgoing ? ' pd-out' : '')}>{children}<span className="pd-time">9:41 {outgoing && <CheckCheck size={13} />}</span></div>;
}

export default function PhoneDemo() {
  const [step, setStep] = useState(0);
  const [seats, setSeats] = useState(2);
  const [playing, setPlaying] = useState(() => !reduceMotion());
  const [visible, setVisible] = useState(true);
  const [run, setRun] = useState(0);
  const root = useRef(null);
  const chat = useRef(null);
  const previousStep = useRef(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if (media.matches) setPlaying(false); };
    media.addEventListener('change', change);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current);
    return () => { observer.disconnect(); media.removeEventListener('change', change); };
  }, []);
  useEffect(() => {
    if (!playing || !visible || step >= delays.length) return;
    const timer = window.setTimeout(() => setStep(s => s + 1), delays[step]);
    return () => window.clearTimeout(timer);
  }, [playing, visible, step, run]);
  useLayoutEffect(() => {
    if (step === 0) chat.current.scrollTop = 0;
    else if (step !== previousStep.current && step !== 1 && step !== 4) {
      chat.current.scrollTo({ top: chat.current.scrollHeight, behavior: reduceMotion() ? 'instant' : 'smooth' });
    }
    previousStep.current = step;
  }, [step, run]);

  function restart() {
    setStep(0); setSeats(2); setRun(n => n + 1); setPlaying(!reduceMotion());
  }
  function respond(yes) {
    setSeats(yes ? 2 : 0); setPlaying(false); setStep(yes ? 3 : 6);
  }
  function choose(n) { setSeats(n); setPlaying(false); setStep(6); }
  const receipt = step >= 5 ? (seats ? seats + (seats === 1 ? ' lugar confirmado' : ' lugares confirmados') : 'Asistencia declinada') : 'Por confirmar';
  return <figure className="pd-demo" ref={root} aria-label="Demostración interactiva de una confirmación en WhatsApp">
    <div className="pd-device"><div className="pd-screen">
      <div className="pd-status" aria-hidden="true"><b>9:41</b><i/><span><Signal size={13} fill="currentColor"/><Wifi size={13}/><BatteryFull size={18}/></span></div>
      <div className="pd-contact"><ChevronLeft size={20} aria-hidden="true"/><span className="pd-avatar"><Flower2 size={19}/></span><span><strong>Te Confirmo</strong><small>Cuenta de empresa</small></span></div>
      <div className="pd-thread" ref={chat} role="group" aria-label="Conversación de ejemplo">
        <span className="pd-day">Hoy</span>
        <div className="pd-invite">
          <div className="pd-card"><img src="/invitations/design-6.webp" alt="" /><span>Boda de<em>María y Andrés</em></span></div>
          <div className="pd-invite-copy">¡Hola, Ana! Reservamos <b>dos lugares</b> para ustedes. ¿Nos acompañan a nuestra boda?<span className="pd-time">9:41</span></div>
          <div className="pd-replies">{[['Sí, confirmo',true],['No podré ir',false]].map(([label,yes])=><button key={label} type="button" onClick={()=>respond(yes)} className={step===1 && yes?'pd-tap':''}><ArrowUpLeft size={12}/>{label}</button>)}</div>
        </div>
        {step>=2 && <Bubble outgoing>{seats ? 'Sí, confirmo' : 'No podré ir'}</Bubble>}
        {step>=3 && seats>0 && <><Bubble>¡Qué gusto! ¿Cuántos lugares confirmas?</Bubble>
          <div className="pd-choices">{[1,2].map(n=><button key={n} type="button" className={step===4 && n===2?'pd-tap':''} onClick={()=>choose(n)}>{n} {n===1?'lugar':'lugares'}</button>)}</div></>}
        {step>=5 && seats>0 && <Bubble outgoing>{seats} {seats===1?'lugar':'lugares'}</Bubble>}
        {step===6 && <Bubble>{seats ? '¡Gracias, Ana! Ya quedó registrada tu confirmación. Nos vemos en la boda.' : 'Gracias por avisarnos, Ana. Te mandamos un abrazo.'}</Bubble>}
      </div>
      <div className="pd-compose" aria-hidden="true"><Plus size={19}/><span><Sticker size={14}/></span><Camera size={17}/><Mic size={17}/></div>
      <div className="pd-home" aria-hidden="true"><i/></div>
    </div></div>
    <figcaption className="pd-meta">
      <div className="pd-result" role="status"><span className={step>=5?'pd-registered':''}>{step>=5?<Check size={11}/>:null}</span>{receipt}</div>
      <div className="pd-controls">
        {step<6 && <button type="button" onClick={()=>setPlaying(x=>!x)} title={playing?'Pausar demostración':'Reproducir demostración'} aria-label={playing?'Pausar demostración':'Reproducir demostración'}>{playing?<Pause size={13}/>:<Play size={13}/>}</button>}
        <button type="button" onClick={restart} title="Reiniciar demostración" aria-label="Reiniciar demostración"><RotateCcw size={14}/></button>
      </div>
    </figcaption>
  </figure>;
}
