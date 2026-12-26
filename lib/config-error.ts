/** A mistake in the deployment. The message is for the log and never holds a value. */
export class ConfigError extends Error {
  override name = "ConfigError";
}
