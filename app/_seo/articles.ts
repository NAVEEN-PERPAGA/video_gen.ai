/** Blog posts, for the /blog index, the sitemap and each post's metadata. */
export interface ArticleInfo {
  path: string;
  /** <title>, 60 characters or fewer. */
  title: string;
  h1: string;
  description: string;
  published: string;
  updated: string;
}

export const bestFreeGenerators: ArticleInfo = {
  path: "/blog/best-free-ai-video-generators",
  title: "10 Best Free AI Video Generators in 2026",
  h1: "The 10 Best Free AI Video Generators in 2026",
  description:
    "The best free AI video generators, compared honestly: what each one is good at, what the free plan really gets you, and the catches to watch for.",
  published: "2026-09-28",
  updated: "2026-12-10",
};

export const howToMakeAiVideo: ArticleInfo = {
  path: "/blog/how-to-make-ai-video",
  title: "How to Make an AI Video (Free, Step by Step)",
  h1: "How to Make an AI Video: A Free, Step-by-Step Guide",
  description:
    "How to make an AI video from text, a photo or a song: write a prompt that works, pick the right model, keep costs low, and edit the clips into one video.",
  published: "2026-09-28",
  updated: "2026-12-10",
};

export const comparisons = [
  {
    slug: "seedance-vs-kling", title: "Seedance vs Kling: camera motion and clip costs",
    description: "Compare supported settings and prices, then test whether a tracking shot keeps a moving subject in frame.",
    models: ["seedance-2-5","kling-video-4-0"],
    prompt: "A cyclist rides from shade into sunlight. The camera tracks alongside at wheel height. The red front wheel stays in the center of the frame.",
    inspect: "Pause as the bicycle crosses into sunlight. Check whether the wheel stays circular, the spokes move continuously and the rider keeps the same jacket. Scrub backward through the transition to catch a sudden camera jump.",
    change: "Repeat with a stationary camera. If the bicycle now looks correct, keep the fixed shot and crop into it during editing. If the bicycle still bends, move farther away and simplify the background.",
  },
  {
    slug: "kling-vs-wan", title: "Kling vs Wan for product videos",
    description: "Check image input support and draft costs before testing whether a moving camera preserves your product.",
    models: ["kling-video-4-0","wan-3-0"],
    prompt: "A matte green teapot rests on a linen cloth. The camera moves slowly to the right, revealing the handle. Soft window light stays on the left.",
    inspect: "Use the same product photo for both takes. Compare the spout, lid and handle against the photo at the start and end. A smooth camera move still fails the test if the object changes shape.",
    change: "Keep the camera still and ask a shadow to pass across the cloth. This gives the frame motion while preserving the angle of the reference. Use the [product video workflow](/ai-product-video-generator) for the final ad.",
  },
  {
    slug: "ai-video-generation-cost", title: "How much does AI video generation cost?",
    description: "Budget for drafts, retries and final clips using the per-second rates for four video models.",
    models: ["gemini-omni-flash-1-2","ltx-2-5-fast","wan-3-0","seedance-2-5"],
    prompt: "Steam rises from a white mug. Static close-up, morning light, plain dark background.",
    inspect: "For a five-second shot with two drafts and one final, multiply the draft rate by ten and the final rate by five. At $0.02 per draft second and $0.10 per final second, the example total is $0.70. A second final adds $0.50.",
    change: "Divide the total you spent by the number of usable seconds. Three $0.20 attempts for one usable five-second shot cost $0.12 per usable second. Compare that figure with a model that succeeds in one pass.",
  },
  {
    slug: "4k-video-models", title: "Which AI video models support 4K?",
    description: "Compare output tiers and test whether a higher resolution preserves texture and fine edges.",
    models: ["gemini-omni-flash-1-2","ltx-2-5-fast","flux-3-1-video"],
    prompt: "Still wide shot of a sailboat at sunrise. Thin rigging crosses a clear sky, small waves roll against the hull.",
    inspect: "Download both files and check the frame dimensions. View at 100% and follow one rope across several frames. Watch for lines that disappear and return. A higher pixel count alone cannot fix broken motion.",
    change: "Try the [4K workflow](/4k-ai-video-generator) with a common reference frame. Compare the same crop and playback speed. Note changes in composition separately from improvements in detail.",
  },
  {
    slug: "ai-video-sound-test", title: "How to test AI video sound and dialogue timing",
    description: "Use a clap, a spoken line and a quiet pause to check audio synchronization across models.",
    models: ["seedance-2-5","wan-3-0","kling-video-4-0"],
    prompt: "Medium shot in a quiet rehearsal room. A performer claps once, pauses, then says 'Ready'. Natural room tone, no music.",
    inspect: "Enable audio on each model. Listen with headphones, then move frame by frame through the clap. Check whether the hands meet at the sound and whether the mouth closes after the last syllable.",
    change: "Remove the spoken line and repeat the clap. If the impact now lines up, make dialogue a separate shot. For an exact script, add a recorded track in the [editor](/edit).",
  },
].map(g => ({ ...g, path: `/blog/${g.slug}`, h1:g.title, published:"2026-12-16", updated:"2026-12-16" }));

export const articles = [...comparisons, bestFreeGenerators, howToMakeAiVideo];
