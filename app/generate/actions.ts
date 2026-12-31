"use server";

import { randomUUID } from "node:crypto";
import { ApiError, apiFetch, apiFetchPage, apiSend, errorMessages } from "@/lib/api";
import { getModel, type MediaType } from "@/lib/runware/models";
import { buildTask, type ComposerValues, validateTask } from "@/lib/runware/request";
import type { Upload } from "@/lib/uploads";

/** A generation as node_scalable returns it (GET/POST .../generations). */
export interface Generation {
  id: number;
  workspaceId: number;
  /** Who started it; null if they've since deleted their account. */
  createdBy: string | null;
  status: "processing" | "completed" | "failed";
  /** Which of videoUrls / imageUrls the results are in. */
  mediaType: MediaType;
  model: string | null;
  videoUrls: string[];
  imageUrls: string[];
  /**
   * For Runware tasks (images too), `{ taskType, request }` where `request` is the task that was sent.
   * For video editor exports, `{ taskType: "render", project }`: the project it was rendered from.
   * `source` is the generation whose video was the input (e.g. the clip it extends).
   */
  videoMetadata: {
    taskType?: string;
    request?: { positivePrompt?: string; settings?: { operation?: string }; duration?: number | string };
    project?: { id: number; name: string };
    source?: { generationId: number; index: number };
  } & Record<string, unknown>;
  /** Temporary warning while processing, otherwise the reason for failure. */
  error: string | null;
  /** Provider cost in USD, when reported. */
  cost: number | null;
  completedAt: string | null;
  createdAt: string;
}

export type GenerateState =
  | {
      errors?: string[];
      generation?: Generation;
      /** The wallet can't cover the generation (402): offer to buy credits. */
      needsCredits?: boolean;
    }
  | undefined;

/**
 * Task fields node_scalable sets itself and rejects if the client sends them
 * (SERVER_FIELDS in its video-models and image-models registries). Image
 * results are always URLs, so the API sets `outputType` for images.
 */
const COMMON_SERVER_FIELDS = ["taskType", "taskUUID", "deliveryMethod", "includeCost", "webhookURL", "uploadEndpoint"];
const SERVER_FIELDS: Record<MediaType, string[]> = {
  video: COMMON_SERVER_FIELDS,
  image: [...COMMON_SERVER_FIELDS, "outputType"],
};

/**
 * Starts a generation in `workspaceId`: a video (text/image to video, or an
 * edit when the task has an input video) or an image, depending on the model.
 * The API answers 202 with a 'processing' generation; poll `getGeneration`
 * for the result.
 */
export async function generate(
  workspaceId: number,
  modelId: string,
  values: ComposerValues,
): Promise<GenerateState> {
  const model = getModel(modelId);
  if (!model) return { errors: ["Unknown model."] };

  // Uploaded files' links expire; swap in fresh ones so Runware can fetch them.
  try {
    values = await withFreshUploadUrls(workspaceId, values);
  } catch (err) {
    return { errors: errorMessages(err, "Could not read an uploaded file.") };
  }

  // Re-check on the server: the client-side hints can be bypassed.
  const task = buildTask(model, values, randomUUID());
  const errors = validateTask(model, values, task);
  if (errors.length > 0) return { errors };

  const body = Object.fromEntries(Object.entries(task).filter(([key]) => !SERVER_FIELDS[model.type].includes(key)));
  // An earlier generation's clip (e.g. one being extended): the API looks up a
  // fresh URL for it and links the new generation to it.
  const source = model.type === "video" ? values.assets.video?.[0]?.generation : undefined;
  if (source) {
    const inputs = { ...(body.inputs as Record<string, unknown>) };
    delete inputs.video;
    body.source = { generationId: source.id, index: source.index };
    if (Object.keys(inputs).length > 0) body.inputs = inputs;
    else delete body.inputs;
  }
  try {
    const generation = await apiFetch<Generation>(`/workspaces/${workspaceId}/generations/${model.type}`, {
      method: "POST",
      body: JSON.stringify(body),
      ...(model.type === "image" && { signal: AbortSignal.timeout(60_000) }),
    });
    return { generation };
  } catch (err) {
    // The 402's message already says what's needed; its details are just the numbers.
    if (err instanceof ApiError && err.status === 402) return { errors: [err.message], needsCredits: true };
    if (model.type === "image" && !(err instanceof ApiError)) {
      return { errors: ["Could not confirm the image request. Check your generation history before retrying."] };
    }
    return { errors: errorMessages(err, "Could not start the generation.") };
  }
}

/** Most models one `generateMany` call starts (the composer's main model plus 3 to compare). */
const MAX_RUNS = 4;

/**
 * Starts one generation per run, all at once: the same prompt on several
 * models, to compare them. Each run is its own generation (and holds its own
 * credits), so some can start while others fail. The answers come back in
 * the runs' order. A single Server Action, because the browser runs Server
 * Actions one after another: separate `generate` calls would queue up.
 */
export async function generateMany(
  workspaceId: number,
  runs: { modelId: string; values: ComposerValues }[],
): Promise<GenerateState[]> {
  if (runs.length === 0 || runs.length > MAX_RUNS) return [{ errors: [`Pick 1 to ${MAX_RUNS} models.`] }];
  return Promise.all(runs.map((run) => generate(workspaceId, run.modelId, run.values)));
}

export type GenerationsPage =
  | { generations: Generation[]; nextCursor: number | null; error?: undefined }
  | { error: string };

/** How many generations one page of the gallery loads. */
const GENERATIONS_PAGE_SIZE = 24;

/**
 * One page of `workspaceId`'s generations, newest first. Pass the previous
 * page's `nextCursor` to continue. The list reports stored statuses only;
 * poll `getGeneration` to move a processing one along.
 */
export async function listGenerations(workspaceId: number, cursor: number | null = null): Promise<GenerationsPage> {
  try {
    const page = await apiFetchPage<Generation>(`/workspaces/${workspaceId}/generations`, {
      limit: GENERATIONS_PAGE_SIZE,
      cursor,
    });
    return { generations: page.items, nextCursor: page.nextCursor as number | null };
  } catch (err) {
    return { error: errorMessages(err, "Could not load the generations.").join(" ") };
  }
}

/**
 * The composer as the signed-in user left it in a workspace: the Agent toggle,
 * the models and their settings. Never the prompt or attachments.
 */
export interface ComposerSetup {
  modelId: string;
  agentMode: boolean;
  /** The model last used in each mode, so switching back returns to it. */
  lastModelIds: Record<MediaType, string>;
  values: Partial<ComposerValues>;
}

/** Null when none is saved yet, or it can't be read: the composer then just opens with its defaults. */
export async function getComposerSetup(workspaceId: number): Promise<ComposerSetup | null> {
  try {
    return await apiFetch<ComposerSetup | null>(`/workspaces/${workspaceId}/composer-setup`);
  } catch (err) {
    console.error("Could not load the composer setup:", err);
    return null;
  }
}

/** Polls a generation; the API checks Runware for the task's status as it answers. */
export async function getGeneration(workspaceId: number, generationId: number): Promise<GenerateState> {
  return fetchGeneration(workspaceId, generationId);
}

async function fetchGeneration(workspaceId: number, generationId: number, signal?: AbortSignal): Promise<GenerateState> {
  try {
    return { generation: await apiFetch<Generation>(`/workspaces/${workspaceId}/generations/${generationId}`, { signal }) };
  } catch (err) {
    return { errors: errorMessages(err, "Could not check the generation.") };
  }
}

/** Poll the images in a comparison concurrently within one Server Action. */
export async function checkImages(workspaceId: number, ids: number[]): Promise<GenerateState[]> {
  if (!Number.isSafeInteger(workspaceId) || !Array.isArray(ids) || ids.length > MAX_RUNS || !ids.every(Number.isSafeInteger)) {
    return [];
  }
  return Promise.all(ids.map((id) => fetchGeneration(workspaceId, id, AbortSignal.timeout(40_000))));
}

/**
 * Deletes a generation. Members can delete their own; admins and owners can
 * delete anyone's (the API enforces this).
 */
export async function deleteGeneration(workspaceId: number, generationId: number): Promise<{ error?: string }> {
  try {
    await apiSend(`/workspaces/${workspaceId}/generations/${generationId}`, { method: "DELETE" });
    return {};
  } catch (err) {
    return { error: errorMessages(err, "Could not delete the generation.").join(" ") };
  }
}

/**
 * Replaces each uploaded file's URL with a freshly signed one from the API,
 * which also proves the upload belongs to this workspace.
 */
async function withFreshUploadUrls(workspaceId: number, values: ComposerValues): Promise<ComposerValues> {
  const assets = Object.fromEntries(
    await Promise.all(
      Object.entries(values.assets).map(async ([key, items]) => [
        key,
        await Promise.all(
          items.map(async (item) => {
            if (item.uploadId === undefined) return item;
            const upload = await apiFetch<Upload>(`/workspaces/${workspaceId}/uploads/${item.uploadId}`);
            if (upload.status !== "uploaded" || !upload.url) {
              throw new ApiError(409, `${item.name ?? "A file"} has not finished uploading.`);
            }
            return { ...item, value: upload.url };
          }),
        ),
      ]),
    ),
  );
  return { ...values, assets };
}
