/**
 * Audio Processing Module
 * Handles watermark removal from audio files using spectral analysis and filtering
 */

export interface AudioProcessingOptions {
  filterIntensity?: number;
  targetFrequencies?: number[];
  noiseReductionLevel?: number;
}

export interface AudioAnalysis {
  duration: number;
  sampleRate: number;
  channels: number;
  hasVoiceWatermark: boolean;
  dominantFrequencies: number[];
  energyLevels: number[];
}

/**
 * Analyzes audio to detect potential watermarks
 */
export async function analyzeAudio(audioBuffer: ArrayBuffer): Promise<AudioAnalysis> {
  // This function is designed to run in the browser context
  if (typeof window === 'undefined') {
    return {
      duration: 0,
      sampleRate: 0,
      channels: 0,
      hasVoiceWatermark: false,
      dominantFrequencies: [],
      energyLevels: [],
    };
  }
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const audioData = await audioContext.decodeAudioData(audioBuffer);
  
  const sampleRate = audioData.sampleRate;
  const channels = audioData.numberOfChannels;
  const duration = audioData.duration;
  
  const channelData = audioData.getChannelData(0);
  
  const fftSize = 2048;
  const offlineContext = new OfflineAudioContext(channels, audioData.length, sampleRate);
  const source = offlineContext.createBufferSource();
  source.buffer = audioData;
  
  const analyzer = offlineContext.createAnalyser();
  analyzer.fftSize = fftSize;
  
  source.connect(analyzer);
  analyzer.connect(offlineContext.destination);
  source.start(0);
  
  const dataArray = new Uint8Array(analyzer.frequencyBinCount);
  analyzer.getByteFrequencyData(dataArray);
  
  const dominantFrequencies: number[] = [];
  const threshold = 150;
  
  for (let i = 0; i < dataArray.length; i++) {
    if (dataArray[i] > threshold) {
      const frequency = (i * sampleRate) / fftSize;
      if (frequency > 10000 && frequency < 22000) {
        dominantFrequencies.push(frequency);
      }
    }
  }
  
  const energyLevels: number[] = [];
  const frameSize = Math.floor(channelData.length / 100);
  for (let i = 0; i < 100; i++) {
    let energy = 0;
    for (let j = 0; j < frameSize; j++) {
      const idx = i * frameSize + j;
      if (idx < channelData.length) {
        energy += channelData[idx] * channelData[idx];
      }
    }
    energyLevels.push(Math.sqrt(energy / frameSize));
  }
  
  return {
    duration,
    sampleRate,
    channels,
    hasVoiceWatermark: dominantFrequencies.length > 0,
    dominantFrequencies: Array.from(new Set(dominantFrequencies.slice(0, 5))),
    energyLevels,
  };
}

/**
 * Removes watermarks from audio using spectral filtering
 */
export async function removeAudioWatermark(
  audioBuffer: ArrayBuffer,
  options: AudioProcessingOptions = {}
): Promise<ArrayBuffer> {
  const {
    filterIntensity = 0.5,
    targetFrequencies = [],
    noiseReductionLevel = 0.3,
  } = options;
  
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const audioData = await audioContext.decodeAudioData(audioBuffer);
  
  const sampleRate = audioData.sampleRate;
  const channels = audioData.numberOfChannels;
  const length = audioData.length;
  
  const offlineContext = new OfflineAudioContext(channels, length, sampleRate);
  const source = offlineContext.createBufferSource();
  source.buffer = audioData;
  
  const filters = [];
  
  const highPass = offlineContext.createBiquadFilter();
  highPass.type = "highpass";
  highPass.frequency.value = 80;
  highPass.Q.value = 1;
  filters.push(highPass);
  
  const notchFilters = targetFrequencies.slice(0, 5).map(() => {
    const filter = offlineContext.createBiquadFilter();
    filter.type = "notch";
    filter.Q.value = 30 * filterIntensity;
    return filter;
  });
  
  targetFrequencies.slice(0, 5).forEach((freq, idx) => {
    if (notchFilters[idx]) {
      notchFilters[idx].frequency.value = freq;
    }
  });
  
  filters.push(...notchFilters);
  
  const lowPass = offlineContext.createBiquadFilter();
  lowPass.type = "lowpass";
  lowPass.frequency.value = 18000;
  lowPass.Q.value = 1;
  filters.push(lowPass);
  
  const compressor = offlineContext.createDynamicsCompressor();
  compressor.threshold.value = -50;
  compressor.knee.value = 40;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;
  
  source.connect(filters[0]);
  for (let i = 0; i < filters.length - 1; i++) {
    filters[i].connect(filters[i + 1]);
  }
  filters[filters.length - 1].connect(compressor);
  compressor.connect(offlineContext.destination);
  
  source.start(0);
  
  const renderedBuffer = await offlineContext.startRendering();
  
  return audioBufferToWav(renderedBuffer);
}

/**
 * Convert AudioBuffer to WAV format
 */
function audioBufferToWav(audioBuffer: AudioBuffer): ArrayBuffer {
  const numberOfChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numberOfChannels * bytesPerSample;
  
  const channelData = [];
  for (let i = 0; i < numberOfChannels; i++) {
    channelData.push(audioBuffer.getChannelData(i));
  }
  
  const interleaved = interleaveChannels(channelData);
  const dataLength = interleaved.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);
  
  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };
  
  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numberOfChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, dataLength, true);
  
  let offset = 44;
  const volume = 0.8;
  for (let i = 0; i < interleaved.length; i++) {
    view.setInt16(offset, interleaved[i] * volume * 0x7fff, true);
    offset += 2;
  }
  
  return buffer;
}

/**
 * Interleave audio channels
 */
function interleaveChannels(channels: Float32Array[]): Float32Array {
  const length = channels[0].length * channels.length;
  const result = new Float32Array(length);
  let index = 0;
  
  for (let i = 0; i < channels[0].length; i++) {
    for (let ch = 0; ch < channels.length; ch++) {
      result[index++] = channels[ch][i];
    }
  }
  
  return result;
}
