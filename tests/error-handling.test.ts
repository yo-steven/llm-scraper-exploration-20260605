import { test, expect, vi, afterEach } from 'vitest'
import LLMScraper from '../src/index.js'
import * as ai from 'ai'

// Mock the AI SDK module
vi.mock('ai', async () => {
  const actual = await vi.importActual('ai')
  return {
    ...actual,
    generateText: vi.fn(),
    streamText: vi.fn(),
  }
})

const mockPage = {
  url: () => 'https://example.com',
  goto: vi.fn(),
  close: vi.fn(),
} as any

const mockOutput = {
  responseFormat: Promise.resolve({ type: 'json', schema: {} }),
} as any

afterEach(() => {
  vi.clearAllMocks()
})

test('generateAISDKCompletions throws error when output is undefined', async () => {
  vi.mocked(ai.generateText).mockResolvedValue({
    output: undefined,
    text: 'Sorry, I cannot extract that.',
    usage: { promptTokens: 10, completionTokens: 5 },
  } as any)

  const scraper = new LLMScraper({} as any)

  await expect(
    scraper.run(mockPage, mockOutput)
  ).rejects.toThrowError('LLM response did not include structured output')
})

test('streamAISDKCompletions throws error when stream creation fails', async () => {
  vi.mocked(ai.streamText).mockImplementation(() => {
    throw new Error('API error')
  })

  const scraper = new LLMScraper({} as any)

  await expect(
    scraper.stream(mockPage, mockOutput)
  ).rejects.toThrowError('Streaming failed')
})
