import {
  generateText,
  streamText,
  type LanguageModel,
  type UserContent,
  type Output,
  ModelMessage,
  type CoreMessage,
  type TextStreamPart,
} from 'ai'
import { ScraperLLMOptions, ScraperGenerateOptions } from './index.js'
import { PreProcessResult } from './preprocess.js'

const systemPrompt =
  'You are a sophisticated web scraper. Extract the contents of the webpage'

const systemCodePrompt =
  "Provide a scraping function in JavaScript that extracts and returns data according to a schema from the current page. The function must be IIFE. No comments or imports. No console.log. The code you generate will be executed straight away, you shouldn't output anything besides runnable code."

function stripMarkdownBackticks(text: string) {
  let trimmed = text.trim()
  trimmed = trimmed.replace(/^```(?:javascript)?\s*/i, '')
  trimmed = trimmed.replace(/\s*```$/i, '')
  return trimmed
}

function prepareAISDKPage(page: PreProcessResult): UserContent {
  if (page.format === 'image') {
    return [
      {
        type: 'image',
        image: page.content,
      },
    ]
  }
  return [{ type: 'text', text: page.content }]
}

export async function generateAISDKCompletions<OUTPUT extends Output.Output = Output.Output<string, string>>(
  model: LanguageModel,
  page: PreProcessResult,
  output: OUTPUT,
  options?: ScraperLLMOptions
) {
  const pageContent = prepareAISDKPage(page)

  const { system = systemPrompt, messages: messagesOptions, ...rest } = options || {}
  const messages: ModelMessage[] = [
    { role: 'user' as const, content: pageContent },
    ...(messagesOptions || []),
  ]

  try {
    const result = await generateText({
      model,
      output,
      system,
      messages,
      ...rest,
    })

    if (result.output === undefined) {
      throw new Error('LLM response did not include structured output. The model may have returned a text explanation instead of the expected schema. Enable logging to inspect the raw response.')
    }

    return {
      data: result.output,
      url: page.url,
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('LLM response did not include structured output')) {
      throw error
    }
    // Re-throw with a helpful message
    throw new Error(
      `Scraping failed: ${(error as Error).message}. The LLM may have returned an unexpected response.`
    )
  }
}

export function streamAISDKCompletions<OUTPUT extends Output.Output = Output.Output<string, string>>(
  model: LanguageModel,
  page: PreProcessResult,
  output: OUTPUT,
  options?: ScraperLLMOptions
) {
  const pageContent = prepareAISDKPage(page)

  const { system = systemPrompt, messages: messagesOptions, ...rest } = options || {}
  const messages: ModelMessage[] = [
    { role: 'user' as const, content: pageContent },
    ...(messagesOptions || []),
  ]

  try {
    const { partialOutputStream } = streamText({
      model,
      output,
      system,
      messages,
      ...rest,
    })

    return {
      stream: partialOutputStream,
      url: page.url,
    }
  } catch (error) {
    throw new Error(
      `Streaming failed: ${(error as Error).message}. The LLM may have returned an unexpected response.`
    )
  }
}

export async function generateAISDKCode<OUTPUT extends Output.Output = Output.Output<string, string>>(
  model: LanguageModel,
  page: PreProcessResult,
  output: OUTPUT,
  options?: ScraperGenerateOptions
) {
  const responseFormat = await output.responseFormat

  // Extract JSON Schema from responseFormat (AI SDK already converts Zod schemas to JSON Schema)
  const jsonSchema =
    responseFormat.type === 'json' && 'schema' in responseFormat
      ? (responseFormat as { schema: unknown }).schema
      : output

  const { system = systemCodePrompt, messages: messagesOptions, ...rest } = options || {}
  const messages = [
    {
      role: 'user' as const,
      content: `Website: ${page.url}
      Schema: ${JSON.stringify(jsonSchema)}
      Content: ${page.content}`,
    },
    ...(messagesOptions || []),
  ]

  try {
    const result = await generateText({
      model,
      system,
      messages,
      ...rest,
    })

    return {
      code: stripMarkdownBackticks(result.text),
      url: page.url,
    }
  } catch (error) {
    throw new Error(
      `Code generation failed: ${(error as Error).message}. The LLM may have returned an unexpected response.`
    )
  }
}
