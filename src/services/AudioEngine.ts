// Web Audio API Synthesis Engine for The Cosmic Zoom
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  
  // Ambient Drone Synth Nodes
  private oscs: OscillatorNode[] = [];
  private oscGains: GainNode[] = [];
  private filter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  
  private isInitialized = false;
  private activeTierId = 0;
  private lastTriggerTime = 0;

  // Chord notes for each tier (in Hz)
  private tierChords: { [key: number]: number[] } = {
    1: [523.25, 659.25, 783.99, 987.77, 1174.66], // Quantum: C5, E5, G5, B5, D6 (High, shimmering)
    2: [440.00, 523.25, 659.25, 783.99, 880.00], // Atomic: A4, C5, E5, G5, A5 (Airy, orbital)
    3: [349.23, 440.00, 523.25, 587.33, 698.46], // Molecular: F4, A4, C5, D5, F5 (Structured, geometric)
    4: [293.66, 349.23, 440.00, 523.25, 587.33], // Cellular: D4, F4, A4, C5, D5 (Warm, organic)
    5: [261.63, 329.63, 392.00, 493.88, 523.25], // Macro: C4, E4, G4, B4, C5 (Grounded, natural)
    6: [130.81, 164.81, 196.00, 246.94, 329.63], // Cosmic: C3, E3, G3, B3, E4 (Deep, orbital space)
    7: [65.41, 98.00, 130.81, 146.83, 196.00],   // Galactic: C2, G2, C3, D3, G3 (Deep sub-bass drone)
  };

  init() {
    if (this.isInitialized) return;

    try {
      // Lazy init AudioContext (Autoplay compliance)
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0, this.ctx.currentTime); // start silent
      
      // Analyser Node for visual HUD waves
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      
      // Delay (Spacial feedback)
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.setValueAtTime(0.4, this.ctx.currentTime);
      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

      // Connect master through analyzer to output
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Connect delay loop
      this.masterGain.connect(this.delayNode);
      this.delayNode.connect(this.delayGain);
      this.delayGain.connect(this.masterGain); // Feedback loop
      this.delayGain.connect(this.analyser);

      // Create Ambient Pad Synth
      this.setupAmbientPad();

      this.isInitialized = true;
      console.log("Audio Engine initialized successfully");
    } catch (e) {
      console.error("Failed to initialize Web Audio API:", e);
    }
  }

  private setupAmbientPad() {
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // Resonant Filter
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(400, t);
    this.filter.Q.setValueAtTime(3.0, t);
    this.filter.connect(this.masterGain);

    // LFO for filter sweeping (ambient breathing)
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.15, t); // Very slow sweep (0.15 Hz)
    
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(150, t); // Sweeps filter by +/- 150Hz
    
    this.lfo.connect(this.lfoGain);
    if (this.filter) {
      this.lfoGain.connect(this.filter.frequency);
    }
    this.lfo.start(t);

    // Setup 4 drone oscillators (detuned chords)
    for (let i = 0; i < 4; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      // Mix of sawtooth and triangle waves for organic warmth
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      
      // Detune slightly for chorus/thick effect
      osc.detune.setValueAtTime((i - 1.5) * 8, t); 
      
      gain.gain.setValueAtTime(0.0, t); // start silent
      
      osc.connect(gain);
      gain.connect(this.filter);
      
      osc.start(t);
      this.oscs.push(osc);
      this.oscGains.push(gain);
    }
  }

  setVolume(volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const targetGain = Math.max(0, Math.min(1, volume));
    this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
  }

  setMute(isMuted: boolean, currentVolume = 0.5) {
    if (!this.ctx || !this.masterGain) return;
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const t = this.ctx.currentTime;
    if (isMuted) {
      this.masterGain.gain.setTargetAtTime(0, t, 0.05);
    } else {
      this.masterGain.gain.setTargetAtTime(currentVolume, t, 0.2);
    }
  }

  updateAmbient(zoom: number, tierId: number) {
    if (!this.isInitialized || !this.ctx || this.oscs.length === 0) return;

    const t = this.ctx.currentTime;
    
    // 1. Dynamic Low-Pass Filter Cutoff mapped to scale
    // Lower scales: higher cutoff (bright, sizzling)
    // Higher scales: lower cutoff (dark, warm, underwater-like)
    if (this.filter && this.lfoGain) {
      const baseCutoff = 1000 - (zoom + 18) * 15; // ranges from ~1000Hz down to ~300Hz
      const clampedCutoff = Math.max(200, Math.min(1600, baseCutoff));
      this.filter.frequency.setTargetAtTime(clampedCutoff, t, 0.5);
      
      // LFO sweep width also depends on scale (wider at subatomic, narrow at cosmic)
      const sweepWidth = 200 - (zoom + 18) * 3;
      this.lfoGain.gain.setTargetAtTime(Math.max(50, sweepWidth), t, 0.5);
    }

    // 2. Map chords based on scale tier
    if (this.activeTierId !== tierId) {
      this.activeTierId = tierId;
      const chord = this.tierChords[tierId] || this.tierChords[5];

      // Schedule transition to the new chord notes
      this.oscs.forEach((osc, idx) => {
        const noteFreq = chord[idx % chord.length];
        
        // Detune a little bit more if it's the cosmic/galactic scale
        const detuneValue = tierId >= 6 ? 12 : 5;
        osc.detune.setTargetAtTime((idx - 1.5) * detuneValue, t, 0.5);
        
        // Smoothly glide pitch (portamento)
        osc.frequency.setTargetAtTime(noteFreq, t, 0.8);
      });

      // Gently balance gains per oscillator based on tier to shape the sound texture
      this.oscGains.forEach((gainNode, idx) => {
        // Sawtooths (index 1 & 3) should be quieter at galactic/universal to avoid harshness,
        // and louder at quantum to give a sizzling particle feel.
        let targetOscGain: number;
        if (idx % 2 === 1) { // Sawtooth
          targetOscGain = tierId <= 2 ? 0.05 : (tierId >= 6 ? 0.01 : 0.03);
        } else { // Triangle
          targetOscGain = tierId >= 6 ? 0.12 : 0.08;
        }
        gainNode.gain.setTargetAtTime(targetOscGain, t, 1.0);
      });
    }

    // 3. Map global delay duration to scale
    // Subatomic: very fast delay (0.05s) for metal feedback
    // Macro: moderate delay (0.3s)
    // Cosmic: long echoing delay (0.7s) for infinite space feel
    if (this.delayNode && this.delayGain) {
      const targetDelay = 0.15 + ((zoom + 18) / 44) * 0.55; // 0.15s to 0.7s
      this.delayNode.delayTime.setTargetAtTime(Math.max(0.05, Math.min(0.9, targetDelay)), t, 1.0);
      
      const targetFeedback = 0.2 + ((zoom + 18) / 44) * 0.3; // 0.2 to 0.5 feedback
      this.delayGain.gain.setTargetAtTime(Math.max(0.1, Math.min(0.65, targetFeedback)), t, 1.0);
    }
  }

  playCollision(velocity: number, zoom: number) {
    if (!this.isInitialized || !this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    // Debounce triggers slightly to avoid audio overload/muddy distortion
    if (now - this.lastTriggerTime < 0.04) return;
    this.lastTriggerTime = now;

    // Volume proportional to collision velocity (clamped)
    const relativeVol = Math.min(1.0, velocity / 12);
    if (relativeVol < 0.05) return; // ignore tiny impacts

    const triggerGainVal = relativeVol * 0.25;

    // Synthesize based on zoom scale
    if (zoom < -9) {
      // SUBATOMIC: Shimmering high metallic click
      this.triggerSubatomicSFX(triggerGainVal, zoom);
    } else if (zoom >= -9 && zoom < 4) {
      // MACRO: Pleasant geometric mallet/thud sound
      this.triggerMacroSFX(triggerGainVal, velocity);
    } else {
      // COSMIC & GALACTIC: Low frequency booming impact
      this.triggerCosmicSFX(triggerGainVal);
    }
  }

  private triggerSubatomicSFX(gainVal: number, zoom: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const bandpass = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    // Frequency increases at lower zoom scale
    const baseFreq = 800 + Math.abs(zoom) * 80;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, t + 0.05);

    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(baseFreq * 1.1, t);
    bandpass.Q.setValueAtTime(8, t);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); // very fast decay

    osc.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.07);
  }

  private triggerMacroSFX(gainVal: number, velocity: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    
    // Dynamic frequency depending on velocity (higher velocity = harder/sharper hit)
    const baseFreq = 160 + (velocity * 12);
    osc.frequency.setValueAtTime(baseFreq, t);
    // Pitch drops over duration (wood block/membrane simulation)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, t + 0.18);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); // medium decay

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.25);
  }

  private triggerCosmicSFX(gainVal: number) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;

    // Low Frequency Sine Boom
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(75, t);
    osc.frequency.exponentialRampToValueAtTime(25, t + 0.6); // deep pitch drops into sub-bass

    oscGain.gain.setValueAtTime(0, t);
    oscGain.gain.linearRampToValueAtTime(gainVal * 1.3, t + 0.01);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);

    // Filtered noise explosion tail
    const bufferSize = this.ctx.sampleRate * 0.5; // 0.5 seconds
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(140, t);
    noiseFilter.frequency.exponentialRampToValueAtTime(20, t + 0.4);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0, t);
    noiseGain.gain.linearRampToValueAtTime(gainVal * 0.6, t + 0.05);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.75);

    noiseNode.start(t);
    noiseNode.stop(t + 0.5);
  }

  getAnalyserData(): Uint8Array | null {
    if (!this.analyser) return null;
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteTimeDomainData(dataArray);
    return dataArray;
  }
}

export const audioEngine = new AudioEngine();
