import { type FreshShot, LONGEST } from './shoot.ts'

export const canShootScreen = (): boolean => !!navigator.mediaDevices?.getDisplayMedia

/** Запасной путь: браузер спросит, какое окно снять. Всё с data-noshot на это время прячем. */
export async function shootScreen(): Promise<FreshShot> {
  const options = { video: true, audio: false, preferCurrentTab: true }
  const stream = await navigator.mediaDevices.getDisplayMedia(options)
  const ours = document.querySelectorAll<HTMLElement>('[data-noshot]')
  for (const element of ours) element.style.visibility = 'hidden'
  try {
    const video = Object.assign(document.createElement('video'), { srcObject: stream, muted: true })
    await video.play()
    await new Promise((resolve) => setTimeout(resolve, 350))
    const share = Math.min(1, LONGEST / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth * share
    canvas.height = video.videoHeight * share
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    const { width: w, height: h } = canvas
    return { url: canvas.toDataURL('image/jpeg', 0.86), w, h, ms: 0, how: 'screen', find: () => '' }
  } finally {
    for (const track of stream.getTracks()) track.stop()
    for (const element of ours) element.style.visibility = ''
  }
}
