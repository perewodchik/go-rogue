// С какого устройства зашли. Модель и версию системы Chrome и Edge говорят, только если спросить отдельно.
interface AgentData {
  getHighEntropyValues(
    names: string[],
  ): Promise<{ model?: string; platform?: string; platformVersion?: string }>
}

const agent = navigator.userAgent
/** iPad представляется компьютером Mac, но у Mac нет сенсорного экрана. */
const isPad = /iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
let told: { model?: string; system?: string } = {}

export async function askDevice(): Promise<void> {
  const { userAgentData } = navigator as Navigator & { userAgentData?: AgentData }
  const known = await userAgentData
    ?.getHighEntropyValues(['model', 'platform', 'platformVersion'])
    .catch(() => null)
  if (!known) return
  const { model, platform, platformVersion = '' } = known
  // Windows 11 называет себя версией 13 и выше: так задумано у Microsoft.
  const major = Number.parseInt(platformVersion)
  const version = platform === 'Windows' ? (major >= 13 ? '11' : '10') : platformVersion
  told = { ...(model && { model }), ...(platform && { system: `${platform} ${version}`.trim() }) }
}

function kindOf(): 'phone' | 'tablet' | 'computer' {
  if (isPad) return 'tablet'
  if (/iPhone|Android.*Mobile/.test(agent)) return 'phone'
  return /Android/.test(agent) ? 'tablet' : 'computer'
}

export const deviceNow = () => ({
  device: kindOf(),
  model: told.model ?? (isPad ? 'iPad' : /iPhone/.exec(agent)?.[0]) ?? null,
  system: told.system ?? /(?:iPhone )?OS [\d_]+|Android [\d.]+/.exec(agent)?.[0].replaceAll('_', '.') ?? null,
  /** Весь экран в точках страницы и сколько в точке настоящих пикселей. */
  screen: `${screen.width}×${screen.height}`,
  ratio: Math.round(devicePixelRatio * 100) / 100,
})
