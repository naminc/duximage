import type { Request, WorkerEvent } from "@/lib/contracts";
import { errorDetails, execute } from "@/lib/processing";

self.onmessage = async (event: MessageEvent<Request>) => {
  const send = (payload: WorkerEvent) => self.postMessage(payload);
  try {
    const results = await execute(event.data, progress => send({ kind: "progress", progress }));
    send({ kind: "result", results });
  } catch (error) { send({ kind: "error", ...errorDetails(error) }); }
};
