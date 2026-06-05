# llm-scraper-exploration-20260605

This repo is a learning experiment by Steven Li based on [mishushakov/llm-scraper](https://github.com/mishushakov/llm-scraper).

It is not affiliated with the original project. It records one day's experiment with the codebase.

## What's different from upstream

1. **`src/models.ts`**: Wrapped `generateText` and `streamText` calls inside both `generateAISDKCompletions` and `streamAISDKCompletions` with try-catch blocks. Added an explicit check for `result.output === undefined` that throws a descriptive error: `"LLM response did not include structured output..."`. The error messages include a suggestion to enable logging to inspect the raw response.

2. **`src/models.ts`**: Applied the same try-catch pattern to `generateAISDKCode` so code generation failures (e.g., API connectivity issues) also produce clear error messages instead of crashing.

3. **`tests/error-handling.test.ts`** (new file): Added unit tests that mock the AI SDK to simulate two scenarios:
   - `generateText` returns `output: undefined` — test expects the custom error message.
   - `streamText` throws synchronously — test expects "Streaming failed: ..." error.

The diff touches 2 files, adds ~15 lines of error handling logic and ~40 lines of test code.

## Status

This repo is not maintained. Issues filed here will not be addressed. If you want the maintained version of the project, use [the upstream repo](https://github.com/mishushakov/llm-scraper).

If something here is useful, port it upstream yourself or open an issue on the upstream repo with a link to this work.



## License

No upstream license file was detected.

## Upstream attribution

Original project: mishushakov/llm-scraper
Upstream commit at fork time: 21bf37a6dcde3a2041f1e6d9fe919656e95e8d8b
