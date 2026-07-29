export function buildAiConfig(baseUrl: string, apiKey: string, model: string) {
  return { baseUrl: baseUrl.replace(/\/+$/, ''), apiKey, model }
}
