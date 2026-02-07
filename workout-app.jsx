import { useState, useEffect, useRef, useCallback } from "react";

const FONT_LINK = "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700&family=Space+Mono:wght@400;700&display=swap";

// Storage key for persisting workout progress
const STORAGE_KEY = "gio-workout-progress";
const STORAGE_VERSION = "1.0";

// Helper to play notification sound when timer ends
const playNotificationSound = () => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = "sine";
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch {
    // Audio not supported, fail silently
  }
};

const YOUTUBE_VIDEOS = {
  "Banded Deficit Push-Ups": "https://www.youtube.com/watch?v=IODxDxX7oi4",
  "DB Floor Press + Band": "https://www.youtube.com/watch?v=uUGDRwge4F8",
  "DB Floor Fly": "https://www.youtube.com/watch?v=0hPqgEEfbHc",
  "Decline Push-Ups + Band": "https://www.youtube.com/watch?v=SKPab2YC8BE",
  "OH DB Tricep Extension": "https://www.youtube.com/watch?v=YbX7Wd8jQ-Q",
  "Band Tricep Pushdown": "https://www.youtube.com/watch?v=OYdGTzBHhEM",
  "SA DB Overhead Press": "https://www.youtube.com/watch?v=Z33VRQmNSf0",
  "DB Lateral Raises": "https://www.youtube.com/watch?v=3VcKaXpzqRo",
  "Hanging Knee Raises": "https://www.youtube.com/watch?v=Pr1ieGZ5atk",
  "Front Plank": "https://www.youtube.com/watch?v=ASdvN_XEl_c",
  "Pull-Ups": "https://www.youtube.com/watch?v=eGo4IYlbE5g",
  "Chin-Ups": "https://www.youtube.com/watch?v=brhRXlOhsSI",
  "SA DB Row": "https://www.youtube.com/watch?v=roCP6wCXPqo",
  "Band Face Pulls": "https://www.youtube.com/watch?v=rep-qVOkqgk",
  "Expander Lat Pulldown": "https://www.youtube.com/watch?v=lueEJGjTuPQ",
  "Band Pull-Aparts": "https://www.youtube.com/watch?v=JObYtU7Y7ag",
  "DB Hammer Curls": "https://www.youtube.com/watch?v=zC3nLlEvin4",
  "DB Concentration Curls": "https://www.youtube.com/watch?v=0AUGkch3tzc",
  "DB Wrist Curls": "https://www.youtube.com/watch?v=7a0i1ql-MNw",
  "DB Romanian Deadlifts": "https://www.youtube.com/watch?v=hQgFixEnOYc",
  "Single-Leg Calf Raises": "https://www.youtube.com/watch?v=OPPyNRw2LbI",
  "Side Plank (R)": "https://www.youtube.com/watch?v=K2VljzCC16g",
  "Decline Push-Ups + Band (B)": "https://www.youtube.com/watch?v=SKPab2YC8BE",
  "Archer Push-Ups": "https://www.youtube.com/watch?v=B4dZF6rjDlk",
  "Band Chest Press": "https://www.youtube.com/watch?v=dBs3WAXZljk",
  "DB Pullover": "https://www.youtube.com/watch?v=dFzUjzfih7k",
  "Band OH Tricep Ext": "https://www.youtube.com/watch?v=8TJHm1Of5oc",
  "DB Skull Crushers": "https://www.youtube.com/watch?v=ir5PsbniVSc",
  "Diamond Push-Ups + Band": "https://www.youtube.com/watch?v=J0DnG1_S3lg",
  "Band Upright Row": "https://www.youtube.com/watch?v=lPcCTwkyiOU",
  "Band Front Raises": "https://www.youtube.com/watch?v=VSwaxSqF3ek",
  "Band Squats": "https://www.youtube.com/watch?v=qxY2oVrpuIw",
  "Walking Lunges": "https://www.youtube.com/watch?v=L8fvypPrzzs",
  "Wide-Grip Pull-Ups": "https://www.youtube.com/watch?v=jphKiGSmWPE",
  "Standard Pull-Ups": "https://www.youtube.com/watch?v=eGo4IYlbE5g",
  "SA DB Row + Band": "https://www.youtube.com/watch?v=roCP6wCXPqo",
  "Band Lat Pulldown": "https://www.youtube.com/watch?v=2Fbl0XxfxXA",
  "Expander Reverse Fly": "https://www.youtube.com/watch?v=lueEJGjTuPQ",
  "Band Standing Curls": "https://www.youtube.com/watch?v=gdA_FO2Xr7I",
  "DB Zottman Curls": "https://www.youtube.com/watch?v=ZrpRBgswtHs",
  "Dead Hang": "https://www.youtube.com/watch?v=dFuI6LvMOZo",
  "Hanging Leg Raises": "https://www.youtube.com/watch?v=Pr1ieGZ5atk",
  "Band Pallof Press": "https://www.youtube.com/watch?v=AH_QZLm_0-s",
  "Banded Dead Bugs": "https://www.youtube.com/watch?v=4XLEnwUr1d8",
};

const EXERCISE_IMAGES = {
  "Banded Deficit Push-Ups": "🫸",
  "DB Floor Press + Band": "🏋️",
  "DB Floor Fly": "🦅",
  "Decline Push-Ups + Band": "📐",
  "OH DB Tricep Extension": "💪",
  "Band Tricep Pushdown": "⬇️",
  "SA DB Overhead Press": "🔝",
  "DB Lateral Raises": "🪽",
  "Hanging Knee Raises": "🦵",
  "Front Plank": "🧘",
  "Pull-Ups": "🏗️",
  "Chin-Ups": "💪",
  "SA DB Row": "🚣",
  "Band Face Pulls": "🎯",
  "Expander Lat Pulldown": "⬇️",
  "Band Pull-Aparts": "↔️",
  "DB Hammer Curls": "🔨",
  "DB Concentration Curls": "🎯",
  "DB Wrist Curls": "✊",
  "DB Romanian Deadlifts": "🦿",
  "Single-Leg Calf Raises": "🦶",
  "Side Plank (R)": "📏",
  "Decline Push-Ups + Band (B)": "📐",
  "Archer Push-Ups": "🏹",
  "Band Chest Press": "🫸",
  "DB Pullover": "🔄",
  "Band OH Tricep Ext": "💪",
  "DB Skull Crushers": "💀",
  "Diamond Push-Ups + Band": "💎",
  "Band Upright Row": "⬆️",
  "Band Front Raises": "🙌",
  "Band Squats": "🦵",
  "Walking Lunges": "🚶",
  "Wide-Grip Pull-Ups": "🏗️",
  "Standard Pull-Ups": "🏗️",
  "SA DB Row + Band": "🚣",
  "Band Lat Pulldown": "⬇️",
  "Expander Reverse Fly": "🦅",
  "Band Standing Curls": "💪",
  "DB Zottman Curls": "🔄",
  "Dead Hang": "🤲",
  "Hanging Leg Raises": "🦵",
  "Band Pallof Press": "🧘",
  "Banded Dead Bugs": "🐛",
};

const MUSCLE_COLORS = {
  "Chest": "#FF4136",
  "Triceps": "#FF851B",
  "Shoulders": "#FFDC00",
  "Back": "#0074D9",
  "Biceps": "#2ECC40",
  "Forearms": "#B10DC9",
  "Core": "#FF6B6B",
  "Legs": "#39CCCC",
};

const WORKOUTS = [
  {
    id: "push-a",
    day: "PUSH A",
    dayNum: "DAY 1",
    subtitle: "Horizontal Chest & Long Head Triceps",
    icon: "🔥",
    schedule: "Monday",
    color: "#FF4136",
    gradient: "linear-gradient(135deg, #FF4136 0%, #FF851B 100%)",
    exercises: [
      { name: "Banded Deficit Push-Ups", sets: 5, reps: "8-12", rest: "120s", tempo: "3-1-2-0", muscles: ["Chest", "Triceps"], equipment: "Push-up bars + 15-20lb band", notes: "Hands wider than shoulders, elbows 45°, chest past bar level. Band across upper back.", priority: true },
      { name: "DB Floor Press + Band", sets: 4, reps: "12-15", rest: "90s", tempo: "3-1-2-1", muscles: ["Chest", "Triceps"], equipment: "6kg DBs + 15lb band under back", notes: "Elbows 45°, pause on floor, squeeze chest at top." },
      { name: "DB Floor Fly", sets: 4, reps: "12-15", rest: "75s", tempo: "4-1-2-1", muscles: ["Chest"], equipment: "6kg DBs + towel under back", notes: "Slow 4s eccentric, deep stretch at bottom, squeeze at top." },
      { name: "Decline Push-Ups + Band", sets: 4, reps: "10-15", rest: "90s", tempo: "2-1-1-0", muscles: ["Chest", "Shoulders"], equipment: "Chair + push-up bars + 15-20lb band", notes: "Feet on chair, rigid plank. Upper chest focus." },
      { name: "OH DB Tricep Extension", sets: 5, reps: "12-15", rest: "90s", tempo: "3-1-2-1", muscles: ["Triceps"], equipment: "6kg DB (both hands)", notes: "🎯 KEY EXERCISE for long head. Arms vertical, lower behind head, full stretch.", priority: true },
      { name: "Band Tricep Pushdown", sets: 4, reps: "15-20", rest: "60s", tempo: "2-0-1-2", muscles: ["Triceps"], equipment: "20-25lb band, door anchor high", notes: "Elbows pinned, squeeze 2s at bottom lockout." },
      { name: "SA DB Overhead Press", sets: 4, reps: "10-12/arm", rest: "75s", tempo: "2-0-2-1", muscles: ["Shoulders"], equipment: "6kg DB + band", notes: "⚠️ RIGHT arm first. +1 bonus set R arm only. Brace core hard.", unilateral: true },
      { name: "DB Lateral Raises", sets: 4, reps: "15-20", rest: "60s", tempo: "2-1-3-0", muscles: ["Shoulders"], equipment: "6kg DBs", notes: "Lead with elbows, 3s lowering. 6kg is perfect for these." },
      { name: "Hanging Knee Raises", sets: 3, reps: "10-15", rest: "60s", tempo: "2-1-2-0", muscles: ["Core"], equipment: "Pull-up bar", notes: "Core finisher. Curl knees to chest, 2s hold at top.", isFinisher: true },
      { name: "Front Plank", sets: 2, reps: "30-45s", rest: "45s", tempo: "Hold", muscles: ["Core"], equipment: "None", notes: "Squeeze glutes, brace core. Scoliosis-safe.", isFinisher: true },
    ]
  },
  {
    id: "pull-a",
    day: "PULL A",
    dayNum: "DAY 2",
    subtitle: "Lat Width & Bicep Mass",
    icon: "⚡",
    schedule: "Tuesday",
    color: "#0074D9",
    gradient: "linear-gradient(135deg, #0074D9 0%, #7FDBFF 100%)",
    exercises: [
      { name: "Pull-Ups", sets: 5, reps: "Max (→8-10)", rest: "150s", tempo: "1-1-3-0", muscles: ["Back", "Biceps"], equipment: "Pull-up bar (band-assist if needed)", notes: "King of back exercises. Dead hang, retract scapulae first, 3s negative.", priority: true },
      { name: "Chin-Ups", sets: 4, reps: "6-12", rest: "120s", tempo: "1-1-3-0", muscles: ["Back", "Biceps"], equipment: "Pull-up bar", notes: "Underhand grip. Easier than pull-ups — more total reps for biceps." },
      { name: "SA DB Row", sets: 4, reps: "12-15/arm", rest: "60s", tempo: "2-1-3-0", muscles: ["Back"], equipment: "6kg DB + chair", notes: "⚠️ RIGHT arm first +1 bonus set R. Row to HIP, not chest — targets lats better.", unilateral: true },
      { name: "Band Face Pulls", sets: 4, reps: "15-20", rest: "60s", tempo: "2-2-2-0", muscles: ["Shoulders", "Back"], equipment: "15-20lb band, door anchor face height", notes: "Pull hands apart at end. Shoulder health + rear delts + posture." },
      { name: "Expander Lat Pulldown", sets: 3, reps: "12-15", rest: "75s", tempo: "2-1-2-0", muscles: ["Back"], equipment: "Twist arm trainer", notes: "Pull handles down and apart behind neck. 20kg variable resistance." },
      { name: "Band Pull-Aparts", sets: 3, reps: "20-25", rest: "45s", tempo: "1-2-2-0", muscles: ["Back", "Shoulders"], equipment: "10-15lb band", notes: "Band touches chest at back. 2s squeeze." },
      { name: "DB Hammer Curls", sets: 4, reps: "12-15", rest: "60s", tempo: "2-1-3-0", muscles: ["Biceps", "Forearms"], equipment: "6kg DBs", notes: "⚠️ RIGHT arm first if alternating. Builds brachialis + forearm mass.", unilateral: true },
      { name: "DB Concentration Curls", sets: 3, reps: "12-15/arm", rest: "45s", tempo: "2-1-3-0", muscles: ["Biceps"], equipment: "6kg DB", notes: "#1 bicep exercise per ACE research. Zero momentum.", unilateral: true },
      { name: "DB Wrist Curls", sets: 3, reps: "15-20 each", rest: "45s", tempo: "2-0-2-0", muscles: ["Forearms"], equipment: "6kg DBs", notes: "Palms up then palms down. Forearm finisher.", isFinisher: true },
      { name: "DB Romanian Deadlifts", sets: 3, reps: "12-15", rest: "60s", tempo: "3-0-2-1", muscles: ["Legs"], equipment: "Both 6kg DBs", notes: "Leg supplement. Slow eccentric, squeeze glutes at top.", isFinisher: true },
      { name: "Single-Leg Calf Raises", sets: 3, reps: "15-20/leg", rest: "45s", tempo: "2-1-2-0", muscles: ["Legs"], equipment: "Step + 6kg DB", notes: "Full stretch at bottom, 2s pause at top.", isFinisher: true },
      { name: "Side Plank (R)", sets: 1, reps: "30-45s", rest: "—", tempo: "Hold", muscles: ["Core"], equipment: "None", notes: "🩺 SCOLIOSIS CORRECTIVE — convex side down. Do this every session.", isFinisher: true },
    ]
  },
  {
    id: "push-b",
    day: "PUSH B",
    dayNum: "DAY 3",
    subtitle: "Upper Chest & Archer Progressions",
    icon: "🏹",
    schedule: "Thursday",
    color: "#FF851B",
    gradient: "linear-gradient(135deg, #FF851B 0%, #FFDC00 100%)",
    exercises: [
      { name: "Decline Push-Ups + Band (B)", sets: 5, reps: "10-15", rest: "120s", tempo: "3-1-1-0", muscles: ["Chest", "Shoulders"], equipment: "Chair + push-up bars + 15-25lb band", notes: "Upper chest builder. Feet on chair, rigid plank.", priority: true },
      { name: "Archer Push-Ups", sets: 4, reps: "6-10/side", rest: "90s", tempo: "3-1-2-0", muscles: ["Chest", "Triceps"], equipment: "Push-up bars (wide)", notes: "⚠️ RIGHT arm as working arm first. ~85-90% bodyweight per arm. Incredible chest builder.", unilateral: true, priority: true },
      { name: "Band Chest Press", sets: 4, reps: "15-20", rest: "75s", tempo: "2-0-1-2", muscles: ["Chest"], equipment: "Stack 20+15lb bands, door anchor chest", notes: "Face away from door. Peak contraction at full extension." },
      { name: "DB Pullover", sets: 4, reps: "12-15", rest: "75s", tempo: "3-1-2-1", muscles: ["Chest", "Back"], equipment: "6kg DB", notes: "Unique chest angle. Deep stretch behind head, pull with pecs." },
      { name: "Band OH Tricep Ext", sets: 5, reps: "12-15", rest: "90s", tempo: "2-0-1-2", muscles: ["Triceps"], equipment: "20-25lb band, door anchor high", notes: "🎯 Long head killer from different angle. Face away, extend forward.", priority: true },
      { name: "DB Skull Crushers", sets: 4, reps: "12-15", rest: "75s", tempo: "3-1-2-0", muscles: ["Triceps"], equipment: "6kg DBs on floor", notes: "Upper arms angled slightly back for more long head stretch." },
      { name: "Diamond Push-Ups + Band", sets: 4, reps: "10-15", rest: "75s", tempo: "2-1-2-0", muscles: ["Triceps", "Chest"], equipment: "Push-up bars + 10-15lb band", notes: "Highest tricep + pec activation of any push-up (EMG research)." },
      { name: "Band Upright Row", sets: 3, reps: "12-15", rest: "60s", tempo: "2-1-2-0", muscles: ["Shoulders"], equipment: "Band, stand on it", notes: "Wide grip, elbows not above nipple line. Superset with front raises." },
      { name: "Band Front Raises", sets: 3, reps: "12-15", rest: "60s", tempo: "2-1-2-0", muscles: ["Shoulders"], equipment: "Band or 6kg DBs", notes: "Alternating arms, raise to shoulder height." },
      { name: "Band Squats", sets: 3, reps: "15-20", rest: "60s", tempo: "3-1-2-0", muscles: ["Legs"], equipment: "Band under feet, handles at shoulders", notes: "Leg supplement. Deep squat, controlled.", isFinisher: true },
      { name: "Walking Lunges", sets: 2, reps: "12/leg", rest: "60s", tempo: "2-0-1-0", muscles: ["Legs"], equipment: "6kg DBs", notes: "Upright torso, controlled steps.", isFinisher: true },
    ]
  },
  {
    id: "pull-b",
    day: "PULL B",
    dayNum: "DAY 4",
    subtitle: "Back Thickness & Forearm Mass",
    icon: "🔩",
    schedule: "Friday",
    color: "#2ECC40",
    gradient: "linear-gradient(135deg, #2ECC40 0%, #39CCCC 100%)",
    exercises: [
      { name: "Wide-Grip Pull-Ups", sets: 4, reps: "5-8", rest: "150s", tempo: "1-1-4-0", muscles: ["Back"], equipment: "Pull-up bar (1.5× shoulder-width)", notes: "V-taper builder. 4s negative. Band-assist as needed.", priority: true },
      { name: "Standard Pull-Ups", sets: 4, reps: "6-10", rest: "120s", tempo: "1-1-3-0", muscles: ["Back", "Biceps"], equipment: "Pull-up bar", notes: "Additional vertical pull volume. Use band if needed." },
      { name: "SA DB Row + Band", sets: 4, reps: "12-15/arm", rest: "60s", tempo: "2-2-3-0", muscles: ["Back"], equipment: "6kg DB + band + chair", notes: "⚠️ RIGHT first +1 bonus set R. Row toward ribcage for thickness focus.", unilateral: true },
      { name: "Band Lat Pulldown", sets: 4, reps: "12-15", rest: "75s", tempo: "2-1-2-0", muscles: ["Back"], equipment: "20-25lb band, door anchor top", notes: "Kneel facing door, wide grip. Pull to upper chest." },
      { name: "Expander Reverse Fly", sets: 3, reps: "12-15", rest: "60s", tempo: "2-2-2-0", muscles: ["Back", "Shoulders"], equipment: "Twist arm trainer", notes: "Pull apart until expander touches chest. Rear delts + rhomboids." },
      { name: "Band Standing Curls", sets: 4, reps: "12-20", rest: "60s", tempo: "2-2-3-0", muscles: ["Biceps"], equipment: "15-20lb band", notes: "⚠️ RIGHT first if alternating. Peak tension at top.", unilateral: true },
      { name: "DB Zottman Curls", sets: 3, reps: "10-12", rest: "60s", tempo: "2-1-4-0", muscles: ["Biceps", "Forearms"], equipment: "6kg DBs", notes: "⚠️ RIGHT first. Curl up supinated, lower pronated (4s). Two-for-one arm exercise.", unilateral: true },
      { name: "Dead Hang", sets: 3, reps: "Max hold (→60s)", rest: "60s", tempo: "Hold", muscles: ["Forearms", "Back"], equipment: "Pull-up bar", notes: "Grip strength + spinal decompression. Great for scoliosis." },
      { name: "Hanging Leg Raises", sets: 3, reps: "10-15", rest: "60s", tempo: "2-1-2-0", muscles: ["Core"], equipment: "Pull-up bar", notes: "Core finisher. Straight legs if possible.", isFinisher: true },
      { name: "Band Pallof Press", sets: 3, reps: "10/side", rest: "45s", tempo: "2-2-2-0", muscles: ["Core"], equipment: "Band, anchor low", notes: "🩺 LEFT side toward anchor = extra right-side engagement for scoliosis.", isFinisher: true },
      { name: "Side Plank (R)", sets: 1, reps: "30-60s", rest: "—", tempo: "Hold", muscles: ["Core"], equipment: "None", notes: "🩺 SCOLIOSIS CORRECTIVE — convex side down.", isFinisher: true },
      { name: "Banded Dead Bugs", sets: 2, reps: "10/side", rest: "45s", tempo: "2-1-2-0", muscles: ["Core"], equipment: "Band anchored low behind", notes: "Maintain lower back contact with floor at all times.", isFinisher: true },
    ]
  }
];

const WARMUP = [
  { name: "Cat-Cow Stretches", duration: "10 reps", icon: "🐱" },
  { name: "Side Opener (R arm over, lean L)", duration: "5×10s holds", icon: "🌊" },
  { name: "Quadruped Thoracic Rotation", duration: "8 reps/side", icon: "🔄" },
  { name: "Band Pull-Aparts", duration: "15 reps", icon: "↔️" },
  { name: "Scapular Push-Ups", duration: "10 reps", icon: "🫸" },
  { name: "Side Plank RIGHT", duration: "20-45s", icon: "📏" },
  { name: "Band Pallof Press", duration: "8 reps/side", icon: "🧘" },
  { name: "Band External Rotation", duration: "12 reps", icon: "🔁" },
];

function RestTimer({ seconds, onComplete }) {
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const onCompleteRef = useRef(onComplete);
  
  // Keep callback ref updated
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!running || timeLeft <= 0) {
      if (timeLeft <= 0 && running) {
        playNotificationSound();
        onCompleteRef.current?.();
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft(p => p - 1), 1000);
    return () => clearTimeout(t);
  }, [running, timeLeft]);

  // Reset timer if seconds prop changes
  useEffect(() => {
    setTimeLeft(seconds);
  }, [seconds]);

  const pct = ((seconds - timeLeft) / seconds) * 100;
  const isComplete = timeLeft <= 0;

  const handleClick = () => {
    if (isComplete) {
      setTimeLeft(seconds);
      setRunning(true);
    } else {
      setRunning(!running);
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
      <button
        onClick={handleClick}
        aria-label={isComplete ? "Restart timer" : running ? "Pause timer" : "Start timer"}
        style={{
          background: running ? "rgba(255,65,54,0.15)" : isComplete ? "rgba(46,204,64,0.25)" : "rgba(46,204,64,0.15)",
          border: `1px solid ${running ? "#FF4136" : "#2ECC40"}`,
          color: running ? "#FF4136" : "#2ECC40",
          padding: "4px 12px", borderRadius: 6, cursor: "pointer",
          fontFamily: "'Space Mono', monospace", fontSize: 11, fontWeight: 700,
          transition: "all 0.2s ease",
        }}
      >
        {isComplete ? "↻ REST" : running ? `⏸ ${timeLeft}s` : `▶ ${timeLeft}s`}
      </button>
      <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ 
          width: `${pct}%`, 
          height: "100%", 
          background: isComplete ? "#2ECC40" : running ? "#FF4136" : "#2ECC40", 
          borderRadius: 2, 
          transition: "width 1s linear" 
        }} />
      </div>
    </div>
  );
}

function ExerciseCard({ exercise, completed, onToggleSet, dayColor }) {
  const [expanded, setExpanded] = useState(false);
  const allDone = completed.every(Boolean);
  const parseRest = (r) => { const m = r.match(/(\d+)/); return m ? parseInt(m[1]) : 60; };

  return (
    <div style={{
      background: allDone ? "rgba(46,204,64,0.06)" : "rgba(255,255,255,0.03)",
      border: `1px solid ${allDone ? "rgba(46,204,64,0.25)" : "rgba(255,255,255,0.08)"}`,
      borderRadius: 16, padding: 0, marginBottom: 12, overflow: "hidden",
      transition: "all 0.3s ease",
      borderLeft: exercise.priority ? `3px solid ${dayColor}` : undefined,
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: "16px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14,
          userSelect: "none",
        }}
      >
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: allDone ? "rgba(46,204,64,0.15)" : `rgba(255,255,255,0.05)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, flexShrink: 0,
          border: `1px solid ${allDone ? "rgba(46,204,64,0.3)" : "rgba(255,255,255,0.08)"}`,
        }}>
          {allDone ? "✅" : (EXERCISE_IMAGES[exercise.name] || "💪")}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{
              fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15,
              color: allDone ? "rgba(46,204,64,0.8)" : "#F0F0F0",
              textDecoration: allDone ? "line-through" : "none",
              textDecorationColor: "rgba(46,204,64,0.4)",
            }}>{exercise.name}</span>
            {exercise.unilateral && (
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                background: "rgba(255,220,0,0.15)", color: "#FFDC00",
                fontFamily: "'Space Mono', monospace", letterSpacing: 0.5,
              }}>R→L</span>
            )}
            {exercise.priority && (
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                background: `${dayColor}22`, color: dayColor,
                fontFamily: "'Space Mono', monospace",
              }}>KEY</span>
            )}
          </div>
          <div style={{
            fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(255,255,255,0.45)",
            marginTop: 3, display: "flex", gap: 12, flexWrap: "wrap",
          }}>
            <span>{exercise.sets}×{exercise.reps}</span>
            <span>Rest {exercise.rest}</span>
            <span>Tempo {exercise.tempo}</span>
          </div>
        </div>

        <div style={{
          fontFamily: "'Space Mono', monospace", fontSize: 12, color: "rgba(255,255,255,0.3)",
          flexShrink: 0,
        }}>
          {completed.filter(Boolean).length}/{exercise.sets} {expanded ? "▲" : "▼"}
        </div>
      </div>

      {expanded && (
        <div style={{ padding: "0 20px 16px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, marginBottom: 10 }}>
            {exercise.muscles.map(m => (
              <span key={m} style={{
                fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 20,
                background: `${MUSCLE_COLORS[m]}20`, color: MUSCLE_COLORS[m],
                fontFamily: "'DM Sans', sans-serif",
              }}>{m}</span>
            ))}
          </div>

          <div style={{
            fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.6)",
            lineHeight: 1.5, marginBottom: 12,
            padding: "10px 14px", background: "rgba(255,255,255,0.03)", borderRadius: 10,
          }}>
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, fontFamily: "'Space Mono', monospace", textTransform: "uppercase", letterSpacing: 1 }}>Equipment</span>
              <div style={{ color: "rgba(255,255,255,0.7)" }}>{exercise.equipment}</div>
            </div>
            <div>
              <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, fontFamily: "'Space Mono', monospace", textTransform: "uppercase", letterSpacing: 1 }}>Form Cues</span>
              <div>{exercise.notes}</div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {Array.from({ length: exercise.sets }).map((_, si) => (
              <div key={si} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleSet(si); }}
                  aria-label={completed[si] ? `Mark set ${si + 1} incomplete` : `Mark set ${si + 1} complete`}
                  style={{
                    width: 32, height: 32, borderRadius: 8, cursor: "pointer",
                    background: completed[si] ? "rgba(46,204,64,0.2)" : "rgba(255,255,255,0.04)",
                    border: `2px solid ${completed[si] ? "#2ECC40" : "rgba(255,255,255,0.12)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.2s ease", fontSize: 14, color: "#2ECC40",
                  }}
                  onMouseOver={(e) => { if (!completed[si]) e.currentTarget.style.borderColor = "rgba(46,204,64,0.5)"; }}
                  onMouseOut={(e) => { if (!completed[si]) e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; }}
                >
                  {completed[si] ? "✓" : ""}
                </button>
                <span style={{
                  fontFamily: "'Space Mono', monospace", fontSize: 12,
                  color: completed[si] ? "rgba(46,204,64,0.6)" : "rgba(255,255,255,0.4)",
                  textDecoration: completed[si] ? "line-through" : "none",
                }}>
                  Set {si + 1} — {exercise.reps} reps
                </span>
                {completed[si] && si < exercise.sets - 1 && !completed[si + 1] && (
                  <RestTimer seconds={parseRest(exercise.rest)} onComplete={() => {}} />
                )}
              </div>
            ))}
          </div>

          {YOUTUBE_VIDEOS[exercise.name] && (
            <a
              href={YOUTUBE_VIDEOS[exercise.name]}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex", alignItems: "center", gap: 8,
                marginTop: 14, padding: "10px 14px", borderRadius: 10,
                background: "rgba(255,0,0,0.08)", border: "1px solid rgba(255,0,0,0.2)",
                textDecoration: "none", transition: "all 0.2s ease",
              }}
              onMouseOver={e => e.currentTarget.style.background = "rgba(255,0,0,0.15)"}
              onMouseOut={e => e.currentTarget.style.background = "rgba(255,0,0,0.08)"}
            >
              <span style={{ fontSize: 20 }}>▶️</span>
              <div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: 12, color: "#FF4136" }}>
                  Watch Form Guide
                </div>
                <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.35)" }}>
                  YouTube Tutorial
                </div>
              </div>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function NutritionTab() {
  return (
    <div style={{ padding: "0 4px" }}>
      <div style={{
        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16, padding: 24, marginBottom: 16,
      }}>
        <h3 style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 28, color: "#FFDC00", margin: "0 0 4px", letterSpacing: 2 }}>
          DAILY TARGETS
        </h3>
        <p style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "0 0 20px" }}>
          56kg → 64kg • 300 kcal surplus • TDEE ~2,347
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {[
            { label: "CALORIES", value: "2,650", unit: "kcal", color: "#FF4136", pct: "100%" },
            { label: "PROTEIN", value: "112g", unit: "2.0g/kg", color: "#2ECC40", pct: "17%" },
            { label: "CARBS", value: "386g", unit: "6.9g/kg", color: "#0074D9", pct: "58%" },
            { label: "FAT", value: "73g", unit: "1.3g/kg", color: "#FF851B", pct: "25%" },
          ].map(m => (
            <div key={m.label} style={{
              background: `${m.color}10`, border: `1px solid ${m.color}30`,
              borderRadius: 12, padding: 16, textAlign: "center",
            }}>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9, color: `${m.color}99`, letterSpacing: 2, marginBottom: 4 }}>{m.label}</div>
              <div style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 32, color: m.color, lineHeight: 1 }}>{m.value}</div>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{m.unit} • {m.pct}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{
        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16, padding: 24, marginBottom: 16,
      }}>
        <h3 style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 22, color: "#2ECC40", margin: "0 0 16px", letterSpacing: 2 }}>
          💊 CREATINE PROTOCOL
        </h3>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>
          Take <span style={{ color: "#2ECC40", fontWeight: 700 }}>5g creatine monohydrate daily</span> — every single day including rest days. Mix into your post-workout shake. On rest days, take with any meal. Drink <span style={{ color: "#0074D9", fontWeight: 700 }}>2.5–3.5L water daily</span>. Expect +1–2kg scale weight in weeks 1–3 (water, not fat — muscles look fuller).
        </div>
      </div>

      <div style={{
        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16, padding: 24, marginBottom: 16,
      }}>
        <h3 style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 22, color: "#FF851B", margin: "0 0 16px", letterSpacing: 2 }}>
          🍽️ MEAL PLAN
        </h3>
        {[
          { time: "7-8 AM", name: "Breakfast", cal: "~650 kcal", desc: "4 whole eggs scrambled + 2 toast + 1 banana", pro: "31g P" },
          { time: "10 AM", name: "Banana Bulk Shake", cal: "~550 kcal", desc: "1 scoop whey + 2 bananas + 2 tbsp PB + ½ cup oats + 1 cup milk", pro: "53g P" },
          { time: "1 PM", name: "Lunch", cal: "~700 kcal", desc: "200g chicken + 1.5 cups rice + veggies + 1 tbsp olive oil", pro: "55g P" },
          { time: "Pre-WO", name: "Snack", cal: "~300 kcal", desc: "1 banana + 2 tbsp peanut butter", pro: "9g P" },
          { time: "Post-WO", name: "Recovery Shake", cal: "~350 kcal", desc: "1 scoop whey + 1 banana + milk + 5g CREATINE", pro: "32g P" },
          { time: "Before Bed", name: "Casein Meal", cal: "~250 kcal", desc: "200g cottage cheese or Greek yogurt + almonds", pro: "25g P" },
        ].map((meal, i) => (
          <div key={i} style={{
            display: "flex", gap: 14, padding: "14px 0",
            borderBottom: i < 5 ? "1px solid rgba(255,255,255,0.05)" : "none",
          }}>
            <div style={{
              fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.3)",
              width: 55, flexShrink: 0, paddingTop: 2,
            }}>{meal.time}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 3 }}>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 14, color: "#F0F0F0" }}>{meal.name}</span>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#FF851B" }}>{meal.cal}</span>
              </div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.4 }}>{meal.desc}</div>
              <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "#2ECC40", marginTop: 2 }}>{meal.pro}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        background: "rgba(255,220,0,0.06)", border: "1px solid rgba(255,220,0,0.15)",
        borderRadius: 16, padding: 24,
      }}>
        <h3 style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 22, color: "#FFDC00", margin: "0 0 16px", letterSpacing: 2 }}>
          📊 PROGRESS TIMELINE
        </h3>
        {[
          { period: "Weeks 1-3", weight: "57-58 kg", note: "Creatine water retention" },
          { period: "Month 1-3", weight: "59-61 kg", note: "~1 kg/month (newbie gains)" },
          { period: "Month 4-8", weight: "61-64 kg", note: "~0.75 kg/month" },
          { period: "Month 8-12", weight: "64+ kg", note: "Goal achieved 🎯" },
        ].map((p, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "10px 0",
            borderBottom: i < 3 ? "1px solid rgba(255,220,0,0.08)" : "none",
          }}>
            <div style={{
              width: 10, height: 10, borderRadius: "50%", flexShrink: 0,
              background: i === 3 ? "#FFDC00" : "rgba(255,220,0,0.3)",
              boxShadow: i === 3 ? "0 0 10px rgba(255,220,0,0.5)" : "none",
            }} />
            <div style={{ flex: 1 }}>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: 13, color: "rgba(255,255,255,0.8)" }}>{p.period}</span>
              <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", marginLeft: 8 }}>{p.note}</span>
            </div>
            <span style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 20, color: "#FFDC00" }}>{p.weight}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WorkoutApp() {
  const [activeTab, setActiveTab] = useState("push-a");
  const [completedSets, setCompletedSets] = useState({});
  const [warmupDone, setWarmupDone] = useState({});
  const [showWarmup, setShowWarmup] = useState(false);
  const scrollRef = useRef(null);

  // Load saved progress from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.version === STORAGE_VERSION) {
          // Only restore today's progress
          const today = new Date().toDateString();
          if (data.date === today) {
            setCompletedSets(data.completedSets || {});
            setWarmupDone(data.warmupDone || {});
          }
        }
      }
    } catch {
      // Failed to load, start fresh
    }
  }, []);

  // Save progress to localStorage whenever it changes
  useEffect(() => {
    try {
      const data = {
        version: STORAGE_VERSION,
        date: new Date().toDateString(),
        completedSets,
        warmupDone,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Failed to save, ignore
    }
  }, [completedSets, warmupDone]);

  const toggleSet = useCallback((exIdx, setIdx) => {
    const key = `${activeTab}-${exIdx}-${setIdx}`;
    setCompletedSets(p => ({ ...p, [key]: !p[key] }));
  }, [activeTab]);

  const resetCurrentWorkout = useCallback(() => {
    if (window.confirm("Reset all progress for this workout?")) {
      setCompletedSets(p => {
        const newState = { ...p };
        Object.keys(newState).forEach(key => {
          if (key.startsWith(activeTab)) {
            delete newState[key];
          }
        });
        return newState;
      });
      setWarmupDone({});
    }
  }, [activeTab]);

  const getCompleted = (exIdx, sets) => {
    return Array.from({ length: sets }).map((_, si) => !!completedSets[`${activeTab}-${exIdx}-${si}`]);
  };

  const currentWorkout = WORKOUTS.find(w => w.id === activeTab);
  const tabs = [...WORKOUTS.map(w => ({ id: w.id, label: w.dayNum, sub: w.day, color: w.color })), { id: "nutrition", label: "FUEL", sub: "NUTRITION", color: "#FFDC00" }];

  const getTotalProgress = () => {
    if (!currentWorkout) return 0;
    let total = 0, done = 0;
    currentWorkout.exercises.forEach((ex, ei) => {
      total += ex.sets;
      for (let si = 0; si < ex.sets; si++) {
        if (completedSets[`${activeTab}-${ei}-${si}`]) done++;
      }
    });
    return total > 0 ? Math.round((done / total) * 100) : 0;
  };

  const progress = activeTab !== "nutrition" ? getTotalProgress() : 0;

  return (
    <div style={{
      minHeight: "100vh", background: "#0A0A0B", color: "#F0F0F0",
      fontFamily: "'DM Sans', sans-serif", position: "relative", overflow: "hidden",
    }}>

      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: "rgba(10,10,11,0.92)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}>
        <div style={{ maxWidth: 600, margin: "0 auto", padding: "16px 20px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div>
              <h1 style={{
                fontFamily: "'Bebas Neue', cursive", fontSize: 28, margin: 0,
                letterSpacing: 3, lineHeight: 1,
                background: currentWorkout ? currentWorkout.gradient : "linear-gradient(135deg, #FFDC00, #FF851B)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              }}>
                MARK GIO
              </h1>
              <p style={{
                fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.3)",
                margin: "2px 0 0", letterSpacing: 1,
              }}>
                PUSH/PULL HYPERTROPHY • 2026 BULK
              </p>
            </div>
            <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: 12 }}>
              {activeTab !== "nutrition" && progress > 0 && (
                <button
                  onClick={resetCurrentWorkout}
                  aria-label="Reset workout progress"
                  title="Reset workout progress"
                  style={{
                    background: "rgba(255,65,54,0.1)",
                    border: "1px solid rgba(255,65,54,0.2)",
                    color: "#FF4136",
                    padding: "6px 10px",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontFamily: "'Space Mono', monospace",
                    fontSize: 10,
                    fontWeight: 700,
                    transition: "all 0.2s ease",
                  }}
                >
                  ↻ RESET
                </button>
              )}
              <div>
                <div style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 22, color: "rgba(255,255,255,0.15)", lineHeight: 1 }}>56→64KG</div>
                {activeTab !== "nutrition" && (
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: progress === 100 ? "#2ECC40" : "rgba(255,255,255,0.3)", marginTop: 2 }}>
                    {progress}% COMPLETE
                  </div>
                )}
              </div>
            </div>
          </div>

          {activeTab !== "nutrition" && (
            <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 12, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 2, transition: "width 0.5s ease",
                width: `${progress}%`,
                background: currentWorkout ? currentWorkout.gradient : "#2ECC40",
              }} />
            </div>
          )}

          <div ref={scrollRef} style={{
            display: "flex", gap: 4, overflowX: "auto", paddingBottom: 0,
            scrollbarWidth: "none", msOverflowStyle: "none",
          }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: activeTab === tab.id ? `${tab.color}18` : "transparent",
                  border: "none", borderBottom: activeTab === tab.id ? `2px solid ${tab.color}` : "2px solid transparent",
                  padding: "8px 14px 10px", cursor: "pointer", flexShrink: 0,
                  transition: "all 0.2s ease",
                }}
              >
                <div style={{
                  fontFamily: "'Bebas Neue', cursive", fontSize: 16,
                  color: activeTab === tab.id ? tab.color : "rgba(255,255,255,0.25)",
                  letterSpacing: 1, lineHeight: 1,
                }}>{tab.label}</div>
                <div style={{
                  fontFamily: "'Space Mono', monospace", fontSize: 8,
                  color: activeTab === tab.id ? `${tab.color}88` : "rgba(255,255,255,0.15)",
                  letterSpacing: 0.5, marginTop: 2,
                }}>{tab.sub}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "140px 16px 100px" }}>
        {activeTab === "nutrition" ? (
          <NutritionTab />
        ) : currentWorkout && (
          <>
            <div style={{
              display: "flex", alignItems: "center", gap: 14, marginBottom: 20, padding: "0 4px",
            }}>
              <span style={{ fontSize: 36 }}>{currentWorkout.icon}</span>
              <div>
                <h2 style={{
                  fontFamily: "'Bebas Neue', cursive", fontSize: 32, margin: 0,
                  letterSpacing: 2, lineHeight: 1,
                  background: currentWorkout.gradient,
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                }}>{currentWorkout.day}</h2>
                <p style={{
                  fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.4)",
                  margin: "2px 0 0",
                }}>{currentWorkout.subtitle} • {currentWorkout.schedule} • ~90 min</p>
              </div>
            </div>

            <button
              onClick={() => setShowWarmup(!showWarmup)}
              style={{
                width: "100%", background: showWarmup ? "rgba(255,220,0,0.08)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${showWarmup ? "rgba(255,220,0,0.2)" : "rgba(255,255,255,0.08)"}`,
                borderRadius: 14, padding: "14px 20px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: 16, transition: "all 0.2s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>🩺</span>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 14, color: "#FFDC00" }}>
                    Scoliosis-Safe Warm-Up
                  </div>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.35)" }}>
                    8 corrective exercises • MANDATORY before every session
                  </div>
                </div>
              </div>
              <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>{showWarmup ? "▲" : "▼"}</span>
            </button>

            {showWarmup && (
              <div style={{
                background: "rgba(255,220,0,0.04)", border: "1px solid rgba(255,220,0,0.1)",
                borderRadius: 14, padding: 16, marginBottom: 16,
              }}>
                {WARMUP.map((w, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "10px 4px",
                    borderBottom: i < WARMUP.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                  }}>
                    <button
                      onClick={() => setWarmupDone(p => ({ ...p, [i]: !p[i] }))}
                      style={{
                        width: 28, height: 28, borderRadius: 7, cursor: "pointer", flexShrink: 0,
                        background: warmupDone[i] ? "rgba(46,204,64,0.2)" : "rgba(255,255,255,0.04)",
                        border: `2px solid ${warmupDone[i] ? "#2ECC40" : "rgba(255,255,255,0.1)"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 12, color: "#2ECC40", transition: "all 0.2s",
                      }}
                    >{warmupDone[i] ? "✓" : ""}</button>
                    <span style={{ fontSize: 18 }}>{w.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: 13,
                        color: warmupDone[i] ? "rgba(46,204,64,0.6)" : "rgba(255,255,255,0.7)",
                        textDecoration: warmupDone[i] ? "line-through" : "none",
                      }}>{w.name}</div>
                    </div>
                    <span style={{
                      fontFamily: "'Space Mono', monospace", fontSize: 10,
                      color: "rgba(255,255,255,0.3)",
                    }}>{w.duration}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{
              fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.2)",
              letterSpacing: 2, textTransform: "uppercase", marginBottom: 10, padding: "0 4px",
            }}>
              {currentWorkout.exercises.filter(e => !e.isFinisher).length} main exercises + {currentWorkout.exercises.filter(e => e.isFinisher).length} finishers
            </div>

            {currentWorkout.exercises.filter(e => !e.isFinisher).map((ex, i) => {
              const realIdx = currentWorkout.exercises.indexOf(ex);
              return (
                <ExerciseCard
                  key={`${currentWorkout.id}-${realIdx}`}
                  exercise={ex}
                  completed={getCompleted(realIdx, ex.sets)}
                  onToggleSet={(si) => toggleSet(realIdx, si)}
                  dayColor={currentWorkout.color}
                />
              );
            })}

            <div style={{
              fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.2)",
              letterSpacing: 2, textTransform: "uppercase", margin: "20px 0 10px", padding: "0 4px",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
              FINISHERS
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
            </div>

            {currentWorkout.exercises.filter(e => e.isFinisher).map((ex) => {
              const realIdx = currentWorkout.exercises.indexOf(ex);
              return (
                <ExerciseCard
                  key={`${currentWorkout.id}-${realIdx}`}
                  exercise={ex}
                  completed={getCompleted(realIdx, ex.sets)}
                  onToggleSet={(si) => toggleSet(realIdx, si)}
                  dayColor={currentWorkout.color}
                />
              );
            })}

            {progress === 100 && (
              <div style={{
                marginTop: 24, padding: 24, borderRadius: 16, textAlign: "center",
                background: "rgba(46,204,64,0.08)", border: "1px solid rgba(46,204,64,0.2)",
              }}>
                <div style={{ fontSize: 48, marginBottom: 8 }}>🏆</div>
                <div style={{ fontFamily: "'Bebas Neue', cursive", fontSize: 28, color: "#2ECC40", letterSpacing: 2 }}>
                  WORKOUT COMPLETE
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.5)", marginTop: 4 }}>
                  Great work, Mark! Don't forget your post-workout shake + 5g creatine.
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
        background: "rgba(10,10,11,0.95)", backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        padding: "10px 20px 14px",
      }}>
        <div style={{
          maxWidth: 600, margin: "0 auto",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.2)" }}>
            ⚠️ RIGHT arm first on all unilateral exercises
          </div>
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "rgba(255,255,255,0.2)" }}>
            171cm • 56→64kg
          </div>
        </div>
      </div>
    </div>
  );
}
