/**
 * Thrown when a named pipeline stage fails.
 * Carries the stage name so partial results can be labelled correctly.
 */
export class PipelineError extends Error {
  constructor(
    public readonly stage: string,
    message: string
  ) {
    super(message)
    this.name = "PipelineError"
  }
}

/**
 * Wraps a pipeline stage function and rethrows as PipelineError so the
 * orchestrator can do partial saves and log the failing stage name.
 */
export async function runStage<T>(
  jobId: string,
  stageName: string,
  fn: () => Promise<T>
): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (err instanceof PipelineError) throw err // already wrapped — bubble up
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[pipeline:${jobId.slice(0,8)}] ❌ Stage "${stageName}" failed: ${message}`)
    throw new PipelineError(stageName, message)
  }
}
