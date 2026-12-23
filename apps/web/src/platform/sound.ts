// Звук без файлов: щелчок касания, отклик деревянной доски и четыре ноты.
let context: AudioContext | undefined
let click: AudioBuffer | undefined

/** Звук не обязателен: браузер может его запретить. */
function play(sound: (audio: AudioContext) => void): void {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    sound(context)
  } catch {
    // Обойдёмся без звука.
  }
}

/** Отзвуки доски: высота, громкость, длина. */
const WOOD = [
  [236, 0.5, 0.11],
  [512, 0.34, 0.075],
  [1130, 0.26, 0.045],
  [2380, 0.2, 0.026],
  [3900, 0.1, 0.014],
] as const

/** Камень коснулся доски. force тише или громче обычного. */
export function playKnock(force = 1): void {
  play((audio) => {
    const at = audio.currentTime + 0.002
    const loudness = force * (0.85 + Math.random() * 0.3)
    const pitch = 0.96 + Math.random() * 0.08
    const out = audio.createGain()
    out.gain.value = 0.5 * loudness
    out.connect(audio.destination)
    playClick(audio, out, at, pitch)
    for (const [tone, volume, length] of WOOD) {
      const { wave, gain } = voice(audio, out)
      wave.frequency.setValueAtTime(tone * pitch * 1.04, at)
      wave.frequency.exponentialRampToValueAtTime(tone * pitch, at + length * 0.5)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(volume, at + 0.0015)
      gain.gain.exponentialRampToValueAtTime(0.0006, at + length)
      wave.start(at)
      wave.stop(at + length + 0.02)
    }
  })
}

const NOTES = [392, 494, 587, 784]
const OVERTONES = [
  [1, 0.16, 0.5],
  [4, 0.05, 0.12],
  [9.2, 0.02, 0.05],
] as const

/** Урок пройден или партия выиграна. */
export function playChime(): void {
  play((audio) =>
    NOTES.forEach((tone, i) => {
      const at = audio.currentTime + 0.05 + i * 0.1
      for (const [times, volume, length] of OVERTONES) {
        const { wave, gain } = voice(audio, audio.destination)
        wave.frequency.value = tone * times
        gain.gain.setValueAtTime(0, at)
        gain.gain.linearRampToValueAtTime(volume, at + 0.004)
        gain.gain.exponentialRampToValueAtTime(0.0005, at + length)
        wave.start(at)
        wave.stop(at + length + 0.02)
      }
    }),
  )
}

function voice(audio: AudioContext, out: AudioNode) {
  const wave = audio.createOscillator()
  const gain = audio.createGain()
  wave.connect(gain).connect(out)
  return { wave, gain }
}

function playClick(audio: AudioContext, out: AudioNode, at: number, pitch: number): void {
  const source = audio.createBufferSource()
  const filter = audio.createBiquadFilter()
  const gain = audio.createGain()
  source.buffer = click ??= noise(audio)
  filter.type = 'bandpass'
  filter.frequency.value = 4200 * pitch
  filter.Q.value = 0.7
  gain.gain.value = 0.9
  source.connect(filter).connect(gain).connect(out)
  source.start(at)
}
function noise(audio: AudioContext): AudioBuffer {
  const buffer = audio.createBuffer(1, audio.sampleRate * 0.03, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.0022))
  return buffer
}
