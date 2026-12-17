/**
 * Generates data/video/models/fal/*.json (video models) and
 * data/video/models/upscale_fal/*.json (upscalers) from fal's OpenAPI files in
 * data/video/schemas/fal/.
 *
 *   node scripts/generate-fal-models.mjs
 *
 * fal splits one model into an endpoint per input mode (text-to-video,
 * image-to-video, reference-to-video), each with its own snake_case request.
 * The app speaks one request shape for every model (the Runware task that
 * lib/runware/request.ts builds and validates), so each fal model is written
 * as ONE model file in that shape: `positivePrompt`, `inputs.frameImages`,
 * `inputs.referenceImages`, `settings.audio`, ... The `fal` block lists the
 * endpoints, and node_scalable (src/modules/generations/generations.falRequest.ts)
 * picks one from the inputs a task carries and translates the task for it:
 * `text`, `image` (frame images), `reference` (reference media), `video`
 * (an input video: the upscalers), or `edit` / `extend` (an input video's
 * `settings.operation`, or reference videos for `edit`: Muse Video 2).
 *
 * Limits, defaults and descriptions are read from the OpenAPI files; prices,
 * rules and copy are set here. Copy the output to node_scalable's
 * models/video/fal/ and models/video/upscale_fal/ as well.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SRC = "data/video/schemas/fal";
const OUT = "data/video/models/fal";
const UPSCALE_OUT = "data/video/models/upscale_fal";

/** The request body schema of a fal OpenAPI file (`folder/endpoint.json`, or `endpoint.json` with no folder). */
function falInput(folder, endpoint) {
  const doc = JSON.parse(readFileSync(join(SRC, folder, `${endpoint}.json`), "utf8"));
  const id = doc.info["x-fal-metadata"].endpointId;
  const ref = doc.paths[`/${id}`].post.requestBody.content["application/json"].schema.$ref;
  const schema = doc.components.schemas[ref.split("/").pop()];
  return { id, playground: doc.info["x-fal-metadata"].playgroundUrl, schema, props: schema.properties };
}

/** The non-null branch of a nullable `anyOf: [T, null]` field. */
const nonNull = (field) => field.anyOf?.find((b) => b.type !== "null") ?? field;

/**
 * Every aspect ratio offered as a size at `p` (1080 for 1080p). fal takes
 * `aspect_ratio`, not pixels: these sizes are the composer's way of picking
 * one (node_scalable maps width/height back to the ratio), so each is exact
 * to its ratio.
 */
function sizesFor(ratios, p = 1080) {
  return ratios.map((ratio) => {
    const [a, b] = ratio.split(":").map(Number);
    const [width, height] = a >= b ? [Math.round((p * a) / b), p] : [p, Math.round((p * b) / a)];
    return { label: `${p}p (${ratio})`, width, height };
  });
}

/** `if width then one of the sizes`, the same shape as Runware's size rule. */
const presetCondition = (sizes) => ({
  if: { anyOf: [{ required: ["width"] }, { required: ["height"] }] },
  then: {
    oneOf: sizes.map((s) => ({ properties: { width: { const: s.width }, height: { const: s.height } } })),
  },
});

const hasInputs = (keys) => ({
  properties: { inputs: { anyOf: keys.map((k) => ({ required: [k] })) } },
  required: ["inputs"],
});
const REFERENCES = ["referenceImages", "referenceVideos", "referenceAudios"];

/** Magi-2 by Sand AI: text, image (first + optional last frame) and reference to video. */
function magi2() {
  const folder = "magi-2";
  const text = falInput(folder, "text-to-video");
  const image = falInput(folder, "image-to-video");
  const reference = falInput(folder, "reference-to-video");

  const prompt = text.props.prompt;
  const duration = text.props.duration;
  const seed = nonNull(text.props.seed);
  const ratios = text.props.aspect_ratio.enum;
  const sizes = sizesFor(ratios);
  const defaultSize = sizes.find((s) => s.label.includes(`(${text.props.aspect_ratio.default})`));
  const refs = reference.props;
  const id = "sand-ai-magi-2";

  return {
    name: "Magi-2",
    organisation: "Sand AI",
    provider: "fal",
    value: "sand-ai:magi@2",
    href: `/models/video/sand-ai/${id}`,
    paid: true,
    type: "video",
    capabilities: ["text-to-video", "image-to-video", "video-to-video", "audio-to-video", "audio"],
    description:
      "Magi-2 is Sand AI's video generation model. It makes 1080p clips of 4 to 30 seconds in six aspect ratios, " +
      "with an optional synchronized soundtrack, from a text prompt, from a first frame (and an optional last frame), " +
      "or guided by up to 10 reference images, 5 reference videos and 5 reference audio clips.",
    schema: text.playground,
    fal: {
      endpoints: { text: text.id, image: image.id, reference: reference.id },
    },
    resolutions: sizes,
    pricing: {
      // Billed per requested second at 1080p; reference media is free (checked on each endpoint's page).
      perSecond: { "1080p": 0.1 },
      source: text.playground,
      checked: "2026-12-15",
    },
    // Width and height stand for the aspect ratio, which fal always takes.
    required: ["taskType", "taskUUID", "model", "width", "height", "duration"],
    rules: [
      "Width × height must be one of the supported sizes.",
      "Frame images can't be combined with reference images, videos or audios.",
      "Enter a prompt, or add a first frame or reference media.",
      "Add a first frame: a last frame can't be used on its own.",
    ],
    conditions: [
      presetCondition(sizes),
      { not: { allOf: [hasInputs(["frameImages"]), hasInputs(REFERENCES)] } },
      { if: { not: hasInputs(["frameImages", ...REFERENCES]) }, then: { required: ["positivePrompt"] } },
      {
        properties: {
          inputs: {
            properties: {
              frameImages: {
                contains: { not: { type: "object", required: ["frame"], properties: { frame: { const: "last" } } } },
              },
            },
          },
        },
      },
    ],
    input: {
      model: { type: "string", const: "sand-ai:magi@2", description: "Model identifier." },
      taskType: { type: "string", const: "videoInference", description: "Identifier for the type of task being performed." },
      taskUUID: { type: "string", format: "uuid", description: "UUID v4 identifier for tracking the task." },
      positivePrompt: {
        type: "string",
        minLength: prompt.minLength,
        maxLength: prompt.maxLength,
        description: `${prompt.description} Optional with a first frame (it then describes the motion) or reference media.`,
      },
      width: { type: "integer", default: defaultSize.width, description: "Width of the output; picks the aspect ratio." },
      height: { type: "integer", default: defaultSize.height, description: "Height of the output; picks the aspect ratio." },
      duration: {
        type: "integer",
        default: duration.default,
        minimum: duration.minimum,
        maximum: duration.maximum,
        description: `${duration.description} Billed per requested second.`,
      },
      seed: { type: "integer", minimum: seed.minimum, maximum: seed.maximum, description: text.props.seed.description },
      settings: {
        type: "object",
        description: "Generation settings.",
        properties: {
          audio: {
            type: "boolean",
            default: text.props.generate_audio.default,
            description: text.props.generate_audio.description,
          },
          promptExpansion: {
            type: "string",
            oneOf: [
              { const: "on", description: "Sand AI rewrites the prompt before generating." },
              { const: "off", description: "The prompt is used as written." },
            ],
            description: "Whether Sand AI rewrites the prompt first. Unset leaves it to the model.",
          },
        },
      },
      inputs: {
        type: "object",
        description: "Input assets for the task.",
        properties: {
          frameImages: {
            type: "array",
            minItems: 1,
            maxItems: 2,
            description: `${image.props.image_url.description} ${image.props.end_image_url.description} Must include a first frame.`,
            items: {
              anyOf: [
                { type: "string", description: "Image input (URL)." },
                {
                  type: "object",
                  properties: {
                    image: { type: "string", description: "Image input (URL)." },
                    frame: {
                      oneOf: [
                        { const: "first", description: "First frame of the video." },
                        { const: "last", description: "Last frame of the video." },
                      ],
                      description: "Target frame position for the image.",
                    },
                  },
                  required: ["image"],
                },
              ],
            },
          },
          referenceImages: {
            type: "array",
            minItems: 1,
            maxItems: refs.reference_image_urls.maxItems,
            description: refs.reference_image_urls.description,
            items: { type: "string", description: "Image input (URL)." },
          },
          referenceVideos: {
            type: "array",
            minItems: 1,
            maxItems: refs.reference_video_urls.maxItems,
            description: refs.reference_video_urls.description,
            items: { type: "string", description: "Video input (URL)." },
          },
          referenceAudios: {
            type: "array",
            minItems: 1,
            maxItems: refs.reference_audio_urls.maxItems,
            description: refs.reference_audio_urls.description,
            items: { type: "string", description: "Audio input (URL)." },
          },
        },
      },
    },
  };
}

/**
 * Muse Video 2 by Meta: five endpoints. Text, image (a first frame only) and
 * reference (images and voice/music clips) make a new clip; `edit`
 * (video-to-video: reference videos, or the input video with
 * `settings.operation` "edit") changes clips; `extend` (continue-video: the
 * input video with `settings.operation` "extend") carries one on. It always
 * makes sound, at 720p.
 */
function museVideo2() {
  const folder = "muse-video-2";
  const text = falInput(folder, "text-to-video");
  const image = falInput(folder, "image-to-video");
  const reference = falInput(folder, "reference-to-video");
  const edit = falInput(folder, "video-to-video");
  const extend = falInput(folder, "continue-video");
  const all = [text, image, reference, edit, extend];

  const duration = text.props.duration;
  const ratios = text.props.aspect_ratio.enum;
  const height = Number.parseInt(text.props.resolution.default, 10);
  const sizes = sizesFor(ratios, height);
  const defaultSize = sizes.find((s) => s.label.includes(`(${text.props.aspect_ratio.default})`));
  // The image endpoint takes a slightly shorter prompt: the shortest applies to all.
  const promptMax = Math.min(...all.map((e) => e.props.prompt.maxLength));
  const refs = edit.props;
  const id = "meta-muse-video-2";
  // fal lists $0.08 per second with "50% off until Jan 1": the base rate is twice that.
  const rate = 0.16;

  return {
    name: "Muse Video 2",
    organisation: "Meta",
    provider: "fal",
    value: "meta:muse-video@2",
    href: `/models/video/meta/${id}`,
    paid: true,
    type: "video",
    capabilities: ["text-to-video", "image-to-video", "video-to-video", "audio-to-video", "edit", "extend", "audio"],
    description:
      "Muse Video 2 is Meta's video generation model. It makes 720p clips of 4 to 30 seconds, always with sound, " +
      "in six aspect ratios: from a text prompt, from a first frame, guided by up to 20 reference images and " +
      "5 voice or music clips, by editing up to 5 videos, or by continuing a clip from its last frame.",
    schema: text.playground,
    fal: {
      endpoints: { text: text.id, image: image.id, reference: reference.id, edit: edit.id, extend: extend.id },
    },
    resolutions: sizes,
    pricing: {
      // Per requested second, the same at every aspect ratio.
      perSecond: { "*": rate },
      // Editing and continuing also bill the input video, up to its last 30 seconds (checked on each endpoint's page).
      inputVideoPerSecond: rate,
      inputVideoMaxSeconds: 30,
      promo: { factor: 0.5, until: "2026-12-31", label: "50% off until 31 Dec" },
      source: text.playground,
      checked: "2026-12-17",
    },
    // Width and height stand for the aspect ratio; without them fal follows the input (or 16:9).
    required: ["taskType", "taskUUID", "model", "positivePrompt", "duration"],
    rules: [
      "Width × height must be one of the supported sizes.",
      "A first frame can't be combined with an input video or reference media.",
      "An input video can't be combined with reference videos.",
      "Edit and extend need an input video.",
    ],
    conditions: [
      presetCondition(sizes),
      { not: { allOf: [hasInputs(["frameImages"]), hasInputs(["video", ...REFERENCES])] } },
      { not: { allOf: [hasInputs(["video"]), hasInputs(["referenceVideos"])] } },
      {
        if: { properties: { settings: { required: ["operation"] } }, required: ["settings"] },
        then: hasInputs(["video"]),
      },
    ],
    input: {
      model: { type: "string", const: "meta:muse-video@2", description: "Model identifier." },
      taskType: { type: "string", const: "videoInference", description: "Identifier for the type of task being performed." },
      taskUUID: { type: "string", format: "uuid", description: "UUID v4 identifier for tracking the task." },
      positivePrompt: {
        type: "string",
        minLength: text.props.prompt.minLength,
        maxLength: promptMax,
        description:
          "What happens in the clip: scene, action, camera and dialogue (in quotes, with the speaker). " +
          "Name attached media as @Image1, @Video1, @Audio1, ... in the order they're attached. " +
          "With an input video, say what to change (edit) or only what happens next (extend; \"Hard cut to\" starts a new scene).",
      },
      width: { type: "integer", default: defaultSize.width, description: "Width of the output; picks the aspect ratio." },
      height: { type: "integer", default: defaultSize.height, description: "Height of the output; picks the aspect ratio." },
      duration: {
        type: "integer",
        default: duration.default,
        minimum: duration.minimum,
        maximum: duration.maximum,
        description: `${duration.description} Billed per requested second; an extension's output holds only the new seconds.`,
      },
      settings: {
        type: "object",
        description: "Generation settings.",
        properties: {
          operation: {
            type: "string",
            oneOf: [
              { const: "edit", description: "Change the input video." },
              { const: "extend", description: "Continue the input video from its last frame." },
            ],
            description: "What to do with the input video. Unset edits it.",
          },
        },
      },
      inputs: {
        type: "object",
        description: "Input assets for the task.",
        properties: {
          frameImages: {
            type: "array",
            minItems: 1,
            maxItems: 1,
            description: image.props.image_url.description,
            items: { type: "string", description: "Image input (URL)." },
          },
          video: {
            type: "string",
            description:
              "The clip to edit or continue, at least 4 seconds long. An edit takes up to 30 seconds of video; " +
              "an extension uses the clip's last 30 seconds. Both bill the input seconds too.",
          },
          referenceImages: {
            type: "array",
            minItems: 1,
            maxItems: refs.reference_image_urls.maxItems,
            description: refs.reference_image_urls.description.replace(/,? named .*$/, "."),
            items: { type: "string", description: "Image input (URL)." },
          },
          referenceVideos: {
            type: "array",
            minItems: 1,
            maxItems: refs.video_urls.maxItems,
            description:
              "Up to 5 videos to edit or draw from, at least 4 seconds each and 30 seconds in all. " +
              "Their seconds are billed as well.",
            items: { type: "string", description: "Video input (URL)." },
          },
          referenceAudios: {
            type: "array",
            minItems: 1,
            maxItems: refs.reference_audio_urls.maxItems,
            description: "Up to 5 voice or music clips; only the first 30 seconds of each are used.",
            items: { type: "string", description: "Audio input (URL)." },
          },
        },
      },
    },
  };
}

/** Scales a per-second rate table, rounded to fal's precision. */
const times = (table, factor) =>
  Object.fromEntries(Object.entries(table).map(([tier, rate]) => [tier, Number((rate * factor).toFixed(4))]));

/** A choice list whose values are fal's own, with a label and help for each. */
const options = (list) => list.map(([value, title, description]) => ({ const: value, title, description }));

/**
 * ByteDance's video upscaler (fal-ai/bytedance-upscaler/upscale/video): one
 * input video, every fal option offered. The output size is one choice in the
 * composer's size menu: a target resolution, or a scale factor (fal's
 * `scale_ratio`, which then overrides the resolution and is capped at 4K).
 */
function bytedanceUpscaler() {
  const up = falInput("", "bytedance-upscaler");
  const p = up.props;
  const resolutions = p.target_resolution.enum.map((r) => r.replace(/k$/, "K"));
  const scales = ["1.5×", "2×", "3×", "4×"];
  const tierHelp = {
    fast: "Essential upscaling, quickest.",
    standard: "Adaptive enhancement for better texture.",
    pro: "Large-model restoration for cinematic quality: slower, and 10 times the price.",
  };
  const presetNames = {
    general: ["General", "All-purpose."],
    ugc: ["User-generated (UGC)", "Short videos shot on phones."],
    short_series: ["Short drama", "Short series and dramas."],
    aigc: ["AI-generated (AIGC)", "Clips made by AI video models."],
    old_film: ["Old film", "Restoring classic footage."],
  };
  const fidelityHelp = {
    high: "Mild enhancement that stays close to the source.",
    medium: "Balanced enhancement.",
  };
  // Standard and fast share a rate; Pro is 10 times it (fal publishes Pro up to 4K, and says 10x).
  const standard = { "1080p": 0.0072, "2K": 0.0144, "4K": 0.0288, "6K": 0.0574, "8K": 0.1148 };

  return {
    name: "ByteDance Video Upscaler",
    organisation: "ByteDance",
    provider: "fal",
    value: "bytedance:upscaler@video",
    href: "/models/video/bytedance/bytedance-upscaler",
    paid: true,
    type: "video",
    capabilities: ["upscale"],
    description:
      "ByteDance's video upscaler sharpens and enlarges an existing video to 1080p, 2K, 4K, 6K or 8K, or by a scale factor, " +
      "and can raise its frame rate up to 120 fps. Presets tune it for everyday footage, phone video, short drama, " +
      "AI-generated clips or old film, and three quality tiers trade speed for detail.",
    schema: up.playground,
    fal: { endpoints: { video: up.id } },
    pricing: {
      // Per second of upscaled video, at 30 fps.
      perSecond: standard,
      bySetting: { setting: "enhancementTier", rates: { pro: times(standard, 10) } },
      // Above 30 fps doubles the rate, above 60 fps quadruples it.
      fpsFactors: [
        { above: 30, factor: 2 },
        { above: 60, factor: 4 },
      ],
      // A scale factor's output size depends on the input, up to 4K: charged at the 4K rate.
      tierAliases: Object.fromEntries(scales.map((s) => [s, "4K"])),
      source: up.playground,
      checked: "2026-12-15",
    },
    required: ["taskType", "taskUUID", "model"],
    rules: ["Add a video to upscale.", "10-bit and 12-bit output need the Pro tier."],
    conditions: [
      { required: ["inputs"], properties: { inputs: { required: ["video"] } } },
      {
        if: {
          properties: { settings: { properties: { bitDepth: { enum: ["10", "12"] } }, required: ["bitDepth"] } },
          required: ["settings"],
        },
        then: {
          properties: { settings: { properties: { enhancementTier: { const: "pro" } }, required: ["enhancementTier"] } },
          required: ["settings"],
        },
      },
    ],
    input: {
      model: { type: "string", const: "bytedance:upscaler@video", description: "Model identifier." },
      taskType: { type: "string", const: "upscale", description: "Identifier for the type of task being performed." },
      taskUUID: { type: "string", format: "uuid", description: "UUID v4 identifier for tracking the task." },
      resolution: {
        type: "string",
        enum: [...resolutions, ...scales],
        default: p.target_resolution.default,
        description:
          "Output size: a target resolution, or a scale factor applied to the input's own size (at most 4K, 3840×2160 pixels in total).",
      },
      fps: {
        type: "integer",
        enum: [24, 25, 30, 48, 50, 60, 90, 120].filter((f) => f >= p.target_fps.minimum && f <= p.target_fps.maximum),
        default: p.target_fps.default,
        description: `${p.target_fps.description} Above 30 fps doubles the price, above 60 fps quadruples it.`,
      },
      settings: {
        type: "object",
        description: "Upscaling settings.",
        properties: {
          enhancementTier: {
            type: "string",
            default: p.enhancement_tier.default,
            oneOf: options(p.enhancement_tier.enum.map((t) => [t, t[0].toUpperCase() + t.slice(1), tierHelp[t]])),
            description: "Enhancement quality tier.",
          },
          enhancementPreset: {
            type: "string",
            default: p.enhancement_preset.default,
            oneOf: options(p.enhancement_preset.enum.map((v) => [v, ...presetNames[v]])),
            description: "What kind of footage to tune the enhancement for.",
          },
          fidelity: {
            type: "string",
            default: p.fidelity.default,
            oneOf: options(p.fidelity.enum.map((v) => [v, v[0].toUpperCase() + v.slice(1), fidelityHelp[v]])),
            description: "Enhancement intensity.",
          },
          bitDepth: {
            type: "string",
            default: String(p.bit_depth.default),
            oneOf: options(p.bit_depth.enum.map((b) => [String(b), `${b}-bit`, b === 8 ? "Standard colour." : "Needs the Pro tier."])),
            description: p.bit_depth.description,
          },
        },
      },
      inputs: {
        type: "object",
        description: "Input assets for the task.",
        properties: {
          video: {
            type: "string",
            description: `${p.video_url.description} MP4, MOV, WebM, M4V or GIF.`,
          },
        },
      },
    },
  };
}

const OUTPUTS = [
  [OUT, "sand-ai-magi-2", magi2()],
  [OUT, "meta-muse-video-2", museVideo2()],
  [UPSCALE_OUT, "bytedance-upscaler", bytedanceUpscaler()],
];
for (const [dir, file, model] of OUTPUTS) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${file}.json`), `${JSON.stringify(model, null, 2)}\n`);
  console.log(`${model.value}: ${model.conditions.length} conditions`);
}
