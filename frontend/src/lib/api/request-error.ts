import type { ApiError, PolicyProblem } from "@hackfusion/shared";

/** A failed API call. `status` is 0 when the server was not reached. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The mistakes in a refused policy. */
    readonly problems: PolicyProblem[] = [],
  ) {
    super(message);
    this.name = "RequestError";
  }

  static async from(response: Response): Promise<RequestError> {
    const body = (await response.json().catch(() => null)) as (ApiError & { problems?: PolicyProblem[] }) | null;
    const message = body?.message ?? response.statusText;
    return new RequestError(
      response.status,
      Array.isArray(message) ? message.join(", ") : message,
      body?.problems,
    );
  }
}
