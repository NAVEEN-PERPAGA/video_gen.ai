import { modelPageBySlug } from "@/app/_seo/model-pages";
import { cheapestPerSecond, modelSpecs, usd } from "@/app/_seo/models";
import type { ToolContent } from "@/app/_seo/tool-page";
import { TIERS } from "@/lib/plans";
import { LTX_23_FAST, lyricCost } from "./lyric-pricing";
import { lyricDemos } from "./lyric-prompts";
import { LIMITS } from "@/lib/editor/timeline";

/**
 * Copy for the tool landing pages (keyword plan: ai-video-keyword-plan.md, section 4).
 * Each page puts its primary keyword in the title, H1, URL and first paragraph.
 * [text](/path) in any string becomes an internal link.
 *
 * Keep the claims true to the product: model names, inputs and limits come
 * from data/video/models; images and videos upload from the device, audio is
 * attached to a generation by URL (the timeline editor at /edit takes audio
 * uploads). Generating always costs credits.
 *
 * Voice: write like a person who uses the tool, talking to someone about to.
 * Open with the reader's situation, not "Our X generator…". Use real examples,
 * say what we'd pick and why, be honest about limits, and vary the rhythm.
 * Avoid filler ("seamless", "unleash", "game-changer") and stacked "X, not Y" lines.
 */

const SEEDANCE_25 = "bytedance:seedance@2.5";

/** A 3-second 360p test on Gemini Omni Flash, the studio's default model and settings. */
const QUICK_TEST = usd(3 * (modelSpecs.find((m) => m.name === "Gemini Omni Flash 1.2")?.fromPerSecond ?? cheapestPerSecond));
const LOWEST_PLAN = Math.min(...TIERS.map((t) => t.price.month));

/** One answer about cost, shared by every page, so it's changed in one place. */
const PRICING_FAQ = {
  q: "How much does it cost to generate a video?",
  a: `Generating costs credits, and the price depends on the model, the length and the resolution. You'll always see the estimate next to the Generate button first, so there are no surprises. A quick 3-second test at 360p on Gemini Omni Flash costs about ${QUICK_TEST}.`,
};

export const home: ToolContent = {
  path: "/",
  title: `AI Video Generator – Compare ${modelSpecs.length} Models Online`,
  description: "Create AI videos from text, photos or music. Compare up to four models side by side, generate synchronized sound and check the price before you start.",
  headline: ["Compare AI Videos.", "Pay What You Want."],
  intro: "Try one prompt on up to four models and compare the results side by side. See the estimated cost before you generate. Buy credits from $5 with no subscription required.",
  preset: {},
  howTo: {
    title: "How to generate your first AI video",
    steps: [
      {
        title: "Describe the shot",
        body: "Write it the way you'd brief someone holding the camera: “a cyclist rides through a puddle on a wet city street at dusk, low tracking shot.” One scene per clip gives the best results.",
      },
      {
        title: "Add optional references",
        body: "Upload a picture to animate, add reference images so a character or product looks the same in every shot, or attach a song by URL and let it shape the visuals.",
      },
      {
        title: "Choose your models",
        body: "Choose the model, the shape and the length. Can't decide? Add up to three more models and they all get the same prompt. Check the price, press Generate, and the clips land in your gallery.",
      },
    ],
  },
  sections: [
    {
      title: "Turn scripts, photos and music into video",
      paragraphs: [
        "Have a script? [Text to video AI](/text-to-video) turns it into scenes, one shot at a time. Have a photo? The [AI image to video](/image-to-video) generator brings it to life. Already filmed something? Change it with a sentence in the [AI video editor](/ai-video-editor), or keep it rolling past the last frame with the [AI video extender](/ai-video-extender).",
        "Musicians can build visuals around a track with the [AI music video generator](/ai-music-video-generator) or put the words on screen with the [lyric video generator](/lyric-video-generator). Selling something? The [AI UGC video generator](/ai-ugc-video-generator) turns a product photo into creator-style ads for TikTok, Reels and Shorts. When the clips are ready, cut them together in the [timeline editor](/edit) and export an MP4 without leaving the site.",
      ],
    },
    {
      title: "Write a prompt that directs the camera",
      paragraphs: [
        "The prompts that work best read like a note to a camera operator: “A slow dolly-in on a ceramic mug on a sunlit kitchen table, steam rising, shallow depth of field, warm morning light.” Name the camera move, the light and the look. Give each clip one action. If you need a sequence, make the shots separately and cut them together afterwards.",
        "Draft cheaply. Test the idea at 360p or 720p, and only render the final at 1080p or 4K once you're happy with the shot. Our guide on [how to make an AI video](/blog/how-to-make-ai-video) goes into more detail.",
      ],
    },
    {
      title: "Choose between text, a photo or a clip",
      paragraphs: [
        "Think about what the viewer must recognise. For a travel film about an imaginary island, [a written prompt](/text-to-video) gives you room to explore. For a holiday rental, start with [a photo of the actual room](/image-to-video). If you already filmed the view and only need to change the weather, try [editing the clip](/ai-video-editor).",
      ],
    },
    {
      title: "Plan a 15-second ad in three shots",
      paragraphs: [
        "Plan backwards from the closing frame. For a 15-second coffee ad, allow three seconds for the pack, seven for the pour and five for the opening shot of the beans. Generate each shot separately. If the pour misses the cup, you can replace those seven seconds and keep both ends of the ad. The [video cost guide](/blog/ai-video-generation-cost) shows how to budget for retries.",
      ],
    },
  ],
  models: {
    title: "Compare model features and prices",
    intro:
      "Check the starting price per second, maximum clip length and resolution for six video models. Your estimate in the studio reflects the settings you choose.",
  },
  useCases: {
    title: "Ideas for your next video",
    items: [
      { title: "Create a Reel or Short", body: "Plan the opening shot, reveal and captions for TikTok and Reels with the [AI Shorts generator](/ai-shorts-generator)." },
      { title: "Show a product in action", body: "Animate a still photo with the [product video generator](/ai-product-video-generator), then cut to a [creator-style demo](/ai-ugc-video-generator)." },
      { title: "Make a music video", body: "Build a [music video](/ai-music-video-generator) around your track or time the words to the beat in a [lyric video](/lyric-video-generator)." },
      { title: "Preview a storyboard", body: "Test the camera path with the [cinematic video generator](/cinematic-ai-video-generator) or bring a sketch to life with the [animation generator](/ai-animation-generator)." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "What is the best AI video generator?",
      a: "It really depends on the shot. Seedance 2.5 is great for long, consistent scenes. LTX-2.5 Fast is quick and cheap for drafts. Gemini Omni Flash goes all the way to 4K. Since they're all here, the practical answer is to send your prompt to two or three at once and keep the best. For the wider market, see our roundup of the [best AI video generators](/blog/best-ai-video-generators).",
    },
    {
      q: "How long can an AI video be?",
      a: "Most models make 5 to 20 seconds per generation. Seedance 2.5 goes up to 30 seconds in a single clip and [HappyWan](/models/happywan) up to 45, and the [AI video extender](/ai-video-extender) can keep any clip going. For anything longer, make several shots and join them in the [timeline editor](/edit), which handles videos up to 10 minutes.",
    },
    {
      q: "Can I use AI-generated videos commercially?",
      a: "Generally, yes. You can use what you generate in your own projects, paid work included, under each model provider's terms. Steer clear of prompts that copy real people, brands or copyrighted characters.",
    },
    {
      q: "How do video credits work?",
      a: `You pay per second of video, at a rate set by the model and the resolution. Prices start at ${usd(cheapestPerSecond)} a second, so a 5-second draft can cost around ${usd(cheapestPerSecond * 5)}. 1080p and 4K on premium models cost more. Credits come with [plans](/pricing) from $${LOWEST_PLAN} a month or as a one-time top-up. They never expire, and failed generations aren't charged.`,
    },
    {
      q: "Which AI video generators make videos with sound?",
      a: "For dialogue, try [HeyGen Video 1.0](/models/heygen-video-1-0). For environmental sounds, try Seedance or Wan. Use the [AI video generator with sound](/ai-video-generator-with-sound) to plan the timing.",
    },
    {
      q: "How do I make a vertical video for Shorts or Reels?",
      a: "Choose 9:16 on a supported model and keep the subject near the center. Leave room for captions above the bottom edge. See the [Shorts workflow](/ai-shorts-generator).",
    },
    {
      q: "How do I keep a character consistent between shots?",
      a: "Reuse the same reference image, model, outfit description and lighting. Change only the action between shots. Check faces and small details before joining the clips in the [editor](/edit).",
    },
    {
      q: "How long does a generation take?",
      a: "Render time varies with the model, resolution, duration and queue. Test a short draft first. You can keep working and check the gallery for the finished clip.",
    },
    {
      q: "Can I download an MP4?",
      a: "Yes. Arrange clips, music and captions in the [timeline editor](/edit), then export the finished sequence as an MP4.",
    },
    {
      q: "What happens to uploaded media?",
      a: "Read the [privacy policy](/privacy) for details about storage, processing and the providers involved before uploading personal material.",
    },
    {
      q: "Can I make 4K AI videos?",
      a: "Yes. Try the [4K AI video generator](/4k-ai-video-generator). Gemini Omni Flash 1.2, LTX-2.5 Fast and [FLUX 3.1 Video](/models/flux-3-1-video) go up to 4K, LTX-2.3 Fast and [HeyGen Video 1.0](/models/heygen-video-1-0) up to 2K and MiniMax H3 up to 1440p. Most other models top out at 720p or 1080p. 4K costs more per second, so it's worth drafting at a lower resolution first.",
    },
    {
      q: "Is VideoGenEditor an alternative to Sora or Veo?",
      a: "In a way. Those are single models from single companies. VideoGenEditor gives you Seedance (ByteDance), Kling, Wan (Alibaba), Gemini Omni Flash (Google), MiniMax, LTX, FLUX and Grok in one place, and you can buy credits once or subscribe. If one model can't get a shot right, you try another without signing up anywhere new. Our [best AI video generators](/blog/best-ai-video-generators) guide covers how the others compare.",
    },
    {
      q: "Do I need to install anything?",
      a: "No. It runs in the browser on desktop and mobile. Sign in with Google and you're ready to go.",
    },
    {
      q: "How do I compare two AI video generators for the same project?",
      a: "Choose the hardest shot in your brief. For a fashion clip, that might be a model turning to show the back of a jacket. Use the same reference and framing in both runs. Check the seams and pattern through the turn, then compare how much of each clip you could actually use.",
    },
  ],
  related: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-music-video-generator", "/ai-video-generator-with-sound", "/4k-ai-video-generator", "/ai-animation-generator", "/ai-shorts-generator", "/ai-product-video-generator", "/cinematic-ai-video-generator"],
};

export const imageToVideo: ToolContent = {
  path: "/image-to-video",
  title: "Image to Video AI – Bring Any Photo to Life Online",
  description:
    "Turn a photo into a video with AI. Upload a picture, say how it should move, and watch it come alive with Seedance, MiniMax, Grok or Gemini in your browser.",
  headline: ["Start With a Photo.", "Direct the Motion."],
  intro: "Turn a still image into video. Describe what moves, what stays still and how the camera follows. Add your photo in the studio.",
  examples: [
    "Keep the face still as a breeze lifts a few strands of hair. Move slowly toward the eyes.",
    "Keep the cabin fixed. Let fog drift across the lake and soften the reflection of the trees.",
  ],
  comparison: {
    description: "Use the same first frame in the studio. Compare camera movement and see which model keeps the details closest to your photo.",
  },
  preset: {
    placeholder: "Describe the movement. Add your starting image in the studio.",
  },
  howTo: {
    title: "How to turn a photo into a video",
    steps: [
      {
        title: "Upload your image",
        body: "Open the studio and attach a PNG, JPG or WebP as the first frame of your video.",
      },
      {
        title: "Describe the motion",
        body: "Say what moves and how: “She turns toward the camera and smiles, light breeze, slow push-in.” One action is plenty.",
      },
      {
        title: "Generate and download",
        body: "Pick a model and a length, check the price, and generate. The video keeps your photo's shape unless you choose a different one.",
      },
    ],
  },
  sections: [
    {
      title: "Set the first and last frames",
      paragraphs: [
        "Most image-to-video tools only take a starting picture. Several models here also take a last frame, so you can upload two images and let the AI work out the movement in between: a before-and-after, day turning into night, a box opening to show what's inside. Other models take reference images instead, which keep a character, outfit or product the same while the scene around it changes.",
      ],
    },
    {
      title: "Choose a model for your photo",
      paragraphs: [
        "Each one animates a little differently, and you can run the same photo through several at once to see which you prefer. Here's where we'd start:",
      ],
      bullets: [
        "LTX-2.5 Fast for quick, cheap tests of an idea, with clips of 6 to 20 seconds.",
        "Seedance 2.5 when faces, products and small details have to stay true to the photo, even in longer shots.",
        "MiniMax H3 Max for expressive, cinematic motion from a single first frame.",
        "Grok Imagine Video 1.5, which is built for image-to-video and gives lively movement from one picture.",
        "Gemini Omni Flash 1.2 for start-to-end frame transitions and output up to 4K.",
      ],
    },
    {
      title: "Keep movement natural",
      bullets: [
        "Start with a sharp, well-lit photo. The AI can't add detail that isn't there.",
        "Spend your words on what changes. The model can already see the photo, so there's no need to describe it.",
        "Match the shape to where you'll post. Vertical photos make good 9:16 Reels and Shorts.",
        "For portraits, small movements look most natural: a blink, a breath, a slight turn of the head.",
        "Want the shot to keep going? Send the result to the [AI video extender](/ai-video-extender).",
      ],
    },
    {
      title: "How is this different from a slideshow?",
      paragraphs: [
        "A slideshow pans and zooms across a still image. Photo to video AI draws brand-new frames, so people blink and turn, water flows and the camera moves through the scene. Starting from words instead? Try [text to video AI](/text-to-video). Want the motion to follow a song? Use the [AI music video generator](/ai-music-video-generator).",
      ],
    },
    {
      title: "How to animate part of a still photo",
      paragraphs: [
        "Imagine a photograph of a cabin beside a lake. You want ripples and a little chimney smoke, but the cabin needs to stay still. Give each moving element a direction. Try “Small ripples travel towards the shore. A thin trail of smoke drifts left. Locked camera. The roof and window frames stay straight.”",
        "Compare the corners of the windows in the first and last frames. If the building shifts, remove the smoke instruction and test the water alone. For a photo where every architectural detail matters, hold the original still in the [timeline editor](/edit) and cut to a separate close-up of the moving water.",
      ],
    },
  ],
  useCases: {
    title: "Photos and artwork to animate",
    items: [
      { title: "Portraits and old photos", body: "Gentle, natural motion for family photos, often for [an AI tribute video](/blog/how-to-make-ai-video)." },
      { title: "Product shots", body: "Turn a packshot into a rotating hero clip for a store page or an ad." },
      { title: "Art and illustrations", body: "Animate paintings, character art and AI images without losing their style." },
      { title: "Real estate and travel", body: "Add a slow camera glide and drifting clouds to photos of places." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "How do I turn a picture into a video with AI?",
      a: "Drop the picture into the prompt box, describe the motion you want, pick a model and press Generate. Your image becomes the first frame and the AI creates the movement from there.",
    },
    {
      q: "What image formats can I upload?",
      a: "PNG, JPEG and WebP files up to 10 MB each. Bigger images can be attached by URL.",
    },
    {
      q: "Can I control the last frame too?",
      a: "Yes. With models that support frame images, you can mark an image as the first or the last frame, and the AI animates the change between them.",
    },
    {
      q: "Will the face in my photo stay the same?",
      a: "Today's models are good at keeping a person recognisable, especially Seedance 2.5 and MiniMax H3 Max. Small, natural movements keep faces most accurate. Big turns and fast action leave the model more to invent.",
    },
    {
      q: "Can I animate old family photos?",
      a: "Yes, and it's one of the most popular uses. Scan prints at high resolution, ask for small movements like a smile or a slow blink, and keep clips short. Our guide on [how to make an AI video](/blog/how-to-make-ai-video) has a section on tribute videos.",
    },
    {
      q: "Why does my photo zoom in when I animate it?",
      a: "A request to move closer or reveal something beyond the frame can introduce camera movement. Match the output shape to the photo, describe a fixed camera and name one thing inside the picture that moves. Leave room around the subject when you crop the source.",
    },
  ],
  related: ["/", "/text-to-video", "/ai-video-extender", "/ai-ugc-video-generator"],
};

export const textToVideo: ToolContent = {
  path: "/text-to-video",
  title: "AI Text to Video Generator – Compare Models Side by Side",
  description:
    "Generate AI videos from text prompts or scripts. Compare Seedance, Kling and more side by side, add sound and preview costs. No subscription required.",
  headline: ["AI Text to Video", "Generator"],
  intro:
    "Turn a sentence or a scene from your script into a video clip. Try the same prompt on up to four AI video models and see the estimated cost before you generate. [Buy credits from $5](/pricing) with no subscription required.",
  preset: {
    placeholder: "Describe the scene: who, what happens, where, camera move, lighting, style…",
  },
  comparison: {
    headline: ["Compare text-to-video models", "side by side"],
    description: "Try the cyclist prompt with Seedance and Kling. Which clip keeps the camera at street level? Does the water splash as the wheel hits the puddle? Check the price per second and open the studio for a cost estimate.",
  },
  howTo: {
    title: "How to generate AI videos from text",
    steps: [
      {
        title: "Describe one scene",
        body: "Start with one sentence. Try “A cyclist crosses a canal bridge at dusk as the camera follows from behind.”",
      },
      {
        title: "Set the format and length",
        body: "Choose a model and clip length. Pick 9:16 for a vertical Short or 16:9 for a widescreen scene. Turn on audio if the model supports it.",
      },
      {
        title: "Review the cost and generate",
        body: "Check the price and press Generate. Not quite right? Change a few words or try another model. Your prompt stays put.",
      },
    ],
  },
  sections: [
    {
      title: "Turn a script into a video, shot by shot",
      paragraphs: [
        "Take one line from a script. “A cyclist splashes through a puddle and smiles” gives you three shots for a storyboard. Start wide to show the bridge, cut to the wheel hitting the water, then show her reaction. Try the three text-to-video prompts below and arrange the clips in the [timeline editor](/edit).",
        "To keep a character or product looking the same from shot to shot, add a reference image. Seedance 2.5, Wan 3.0 and MiniMax H3 all use reference images to hold faces, outfits and objects steady.",
      ],
    },
    {
      title: "AI video prompt examples for camera movement and sound",
      paragraphs: ["Keep the cyclist and the street the same while you change one detail. Try “fixed camera” to watch the rider pass, then “low tracking shot” to move with the wheel."],
      bullets: [
        "Who or what: a few specific details go a long way (“a red-haired cyclist in a yellow rain jacket”).",
        "What happens: one clear movement (“rides through a puddle, water splashing”).",
        "Where and when: “a narrow Amsterdam street at dusk, wet cobblestones”.",
        "The camera: “low-angle tracking shot”, “slow dolly-in”, “drone flyover”.",
        "Style and light: “cinematic, 35mm film grain, neon reflections”.",
        "Sound, on models with audio: “rain, distant traffic, a bicycle bell”.",
      ],
    },
    {
      title: "Which AI video model fits your prompt?",
      paragraphs: [
        "Test the idea cheaply first, with LTX-2.5 Fast or a 360p run on Gemini Omni Flash, then take the prompt that works to a higher-end model. Seedance 2.5 handles long, multi-part instructions well and holds a scene together. Wan 3.0 can also read a document or a web page as context, which helps when you're turning an article into an explainer. Gemini Omni Flash 1.2 goes up to 4K when you need every detail.",
        "Would you rather start from a picture? Use the [AI image to video](/image-to-video) generator. Need to change a clip afterwards? Open it in the [AI video editor](/ai-video-editor).",
      ],
    },
    {
      title: "Match each shot to the narration",
      paragraphs: [
        "Read the narration aloud and mark the words that need a matching picture. Take the line “By the time the city wakes up, our first loaves are on the shelves.” Start on a quiet street, cut to a baker opening the oven on “wakes up” and show the bread rack as the sentence ends.",
        "Write a separate prompt for each image. For the middle shot, try “Side view of a baker opening a steel oven door. Steam rolls up into the light from a small window. Fixed camera.” Put the recording on the [timeline](/edit) and trim each picture to the spoken cue.",
      ],
    },
  ],
  useCases: {
    title: "Short videos you can create from text",
    items: [
      { title: "Create a narrated Short", body: "Turn each line of narration into a vertical clip for a [YouTube Short](/ai-shorts-generator)." },
      { title: "Explain a process", body: "Show how something works with a sequence of close-ups." },
      { title: "Test a product ad", body: "Try two openings for a [product video](/ai-product-video-generator). Compare a slow orbit around a cold drink with a close-up of the first splash." },
      { title: "Pitch a film scene", body: "Test a [cinematic camera move](/cinematic-ai-video-generator) before filming. Follow an actor through a doorway or hold the camera still as they leave." },
    ],
  },
  faqs: [
    { ...PRICING_FAQ, q: "How much does it cost to generate a video from text?" },
    {
      q: "What is text to video AI?",
      a: "An AI text-to-video generator creates a moving clip from a written description. You can start with a single sentence and let the model fill in details like lighting and camera movement.",
    },
    {
      q: "Can I generate AI videos without a monthly subscription?",
      a: "Yes. You can [buy credits from $5](/pricing) and pay as you go. Each clip uses credits, so check the total estimate when you compare multiple models.",
    },
    {
      q: "How do I compare AI video generators with the same prompt?",
      a: "Choose two to four models above and open the studio. Use the same duration and aspect ratio where possible. For a realistic shot, watch how the rider pedals, whether the wheels stay round and how the water moves when the tyre hits it.",
    },
    {
      q: "Can I turn a whole script into a video?",
      a: "Yes, shot by shot. Each generation is one continuous clip, so split the script into scenes, generate each one, and put them in order in the [timeline editor](/edit). Keep character descriptions identical, or use a reference image, so people look the same throughout.",
    },
    {
      q: "Can I generate a video from text with sound?",
      a: "Yes. Choose an [AI video model with sound](/ai-video-generator-with-sound), such as Seedance 2.5 or Wan 3.0, and enable audio. Give the sound a cue in the prompt, such as “A bicycle bell rings just before the front wheel hits the puddle.”",
    },
    {
      q: "How long can a text-to-video clip be?",
      a: "Most clips are 5 to 20 seconds long. HappyWan supports up to 45 seconds. For a longer scene, [extend a video](/ai-video-extender) or join several shots in the editor.",
    },
    {
      q: "How long does it take to generate a video?",
      a: "Anywhere from under a minute to a few minutes, depending on the model, the length and the resolution. Fast models like LTX-2.5 Fast come back quickest.",
    },
    {
      q: "Why does my AI video skip the last action in my prompt?",
      a: "The earlier actions may take up the whole shot. Start closer to the moment you need. If a baker has to walk across the room, pick up a tray and open the oven, try beginning with the tray already in hand. Give the next action its own clip if timing still feels rushed.",
    },
  ],
  related: ["/", "/image-to-video", "/ai-video-editor", "/ai-video-extender"],
};

export const lyricVideo: ToolContent = {
  path: "/lyric-video-generator",
  title: "AI Lyric Video Generator – Make a Lyric Video Online",
  description: "Make a lyric video with AI backgrounds. Compare four models, time lyrics by hand and export an MP4 for YouTube, Reels or TikTok. See the cost upfront.",
  headline: ["AI Lyric Video Generator", "Your Music. Your Visuals."],
  submitLabel: "Create my lyric video",
  socialImage: {
    url: "/lyrics/share.png", width: 1200, height: 630,
    alt: "AI Lyric Video Generator with a lyric line over a sunset lake",
  },
  intro: "Compare AI lyric video backgrounds from up to four models. Add a song by URL in the studio or upload an MP3 in the editor. Time each lyric line by hand, then export an MP4 for YouTube, Reels or TikTok.",
  examples: [lyricDemos[0].prompt, lyricDemos[2].prompt],
  comparison: {
    headline: ["Compare AI models", "for your lyric video"],
    pricingGuide: { href: "/blog/lyric-video-cost", label: "Plan your lyric video budget" },
    description: "Try one verse across two to four models. Compare camera movement, space for captions and the cost per second. Check each model’s audio options in the studio before generating.",
    models: ["ltx-2-3-fast", "seedance-2-6", "happywan", "flux-3-1-video"],
  },
  preset: {
    modelId: LTX_23_FAST,
    placeholder: "Describe a background for your song. Where should the lyrics appear?",
  },
  howTo: {
    title: "How to make a lyric video with AI",
    steps: [
      {
        title: "Pick a verse or chorus",
        body: "Describe the scene above. In the studio, open Add media and paste a direct audio URL. [LTX-2.3 Fast](/models/ltx-2-3-fast) accepts up to 30 seconds of audio and generates 1–20 seconds of video per clip.",
      },
      {
        title: "Generate a background",
        body: "Keep movement away from the words. Check the duration and price, then generate a short test. If your song is on your device, you can generate the visuals first and [add your MP3 later](/blog/mp3-to-lyric-video).",
      },
      {
        title: "Time the lyrics and export",
        body: "In the [timeline editor](/edit), add the full song and your clips. Set clip volume to zero if the song is already on a separate track. Add text at each vocal cue, set its duration and export an MP4.",
      },
    ],
  },
  sections: [
    {
      title: "Generate a background for your lyrics",
      paragraphs: [
        "Give the camera one job. For a quiet verse, let the rain move while the window stays still. For the chorus, widen the shot to reveal a city. Keep the same colors so the cut feels connected.",
        "Already have artwork? [Animate your album cover](/image-to-video) with a small change, such as drifting clouds behind the subject. Keep the lettering still. For a performance or story without captions, try the [AI music video generator](/ai-music-video-generator).",
      ],
    },
    {
      title: "Choose a lyric video style",
      bullets: [
        "For a ballad, let a line linger through a pause over warm light and slow movement.",
        "For a fast verse, cut between short phrases on a steady background. Give the final word room before the next line appears.",
        "For a music visualizer with lyrics, keep waves and particles near the edges. A generated pulse can suggest rhythm without measuring every beat.",
        "For an illustrated track, repeat the same palette and framing across verses. Try a new angle when the chorus starts.",
      ],
    },
    {
      title: "Sync lyrics with the vocals",
      paragraphs: [
        "This online lyric video maker uses manual timing. Pause at the first word and choose Add text at playhead. Enter the line, listen for the next phrase and set Starts at and Duration in seconds.",
        "For the sunset example, put “The sky kept your colors” at 0 seconds for 3 seconds. Start “Long after you left” at 3 seconds for another 3. Adjust both cues to match your own recording.",
        "Check the brightest frame with the sound off. If the lettering disappears, move it or turn on the text background. Keep lyrics editable so a spelling fix never requires another video generation.",
      ],
    },
  ],
  useCases: {
    title: "Choose a cut for your release",
    items: [
      { title: "Full song", body: "Build a [YouTube lyric video](/blog/youtube-lyric-video) around the full recording. Reuse one shot each time the chorus returns." },
      { title: "Chorus teaser", body: "Make a [vertical clip for Reels](/blog/animated-lyrics-reels) or Shorts. Start on the first sung word and check the last line on a phone." },
      { title: "Square announcement", body: "Set a short excerpt over your cover art for a feed post. Keep the words clear of the title and artist name." },
      { title: "Spotify Canvas", body: "Use a separate 3–8 second vertical loop without timed lyrics. [Spotify’s Canvas guidelines](https://support.spotify.com/artists/article/canvas-guidelines/) explain why the loop won’t stay in sync with the vocals." },
    ],
  },
  faqs: [
    { q: "How do I make a lyric video with AI?", a: "Generate a background, add the recording in the editor, then place a text clip at each vocal cue. Try the [step-by-step walkthrough](/blog/how-to-make-a-lyric-video) with a six-second section first." },
    { q: "Does the AI automatically transcribe or sync my lyrics?", a: "No. Audio can guide the visuals, but it does not create timed captions. Enter your own words and set each line’s start time and duration in the editor." },
    { q: "Can I upload an MP3 file?", a: "Yes, in the [timeline editor](/edit). It accepts MP3, WAV and M4A files. For audio-driven generation in the studio, paste a direct link to a short audio file." },
    { q: "How much of my song can I use in one generation?", a: "LTX-2.3 Fast accepts up to 30 seconds of audio input. It produces a 1–20 second video and trims the audio to fit that clip." },
    { q: "Can I make a full-length lyric video?", a: `Yes. An editor project supports up to ${LIMITS.durationSeconds / 60} minutes, ${LIMITS.clips} visual clips and ${LIMITS.texts} text clips. For more lines, group phrases that appear together or split the song into sections.` },
    { q: "How much does a three-minute lyric video cost?", a: `At LTX-2.3 Fast rates, 180 seconds of new footage costs about ${lyricCost(180)} at 720p or ${lyricCost(180, "1080p")} at 1080p before retries. Reusing a chorus reduces the amount you need to generate.` },
    { q: "Which AI model should I use for a lyric video?", a: "Start with [LTX-2.3 Fast](/models/ltx-2-3-fast) for an audio-driven test. To compare alternatives, use the same prompt and check whether movement crosses the words. Reference audio behaves differently across models." },
    { q: "Can I use my album cover as the background?", a: "Yes. Import the image directly in the editor for a still background or use [image to video](/image-to-video) for a moving version. Check any cover text for distortion." },
    { q: "How do I keep lyrics readable over moving footage?", a: "Keep bright objects away from the words. Shorten long phrases, adjust the text color and add a dark backing if the shot changes brightness." },
    { q: "Can I change the font size, color and position?", a: "Yes. Select the text clip, adjust its size and color, and choose Top, Middle or Bottom. You can also switch the background behind the text on or off." },
    { q: "Can I make a lyric video for YouTube?", a: "Choose Landscape (16:9) in the editor for a 1920 × 1080 MP4. Check the opening, the first chorus and the final line after export." },
    { q: "Can I export vertical lyrics for Reels, TikTok and Shorts?", a: "Choose Portrait (9:16) for a 1080 × 1920 video. Break long lines earlier than you would for a landscape video and check the placement against the app controls." },
    { q: "Can I use lyrics in another language?", a: "You enter the lyrics yourself. Test a short line with the script, accents and punctuation you need. Check the exported file for missing characters or incorrect line breaks before finishing the song." },
    { q: "Will my lyric video have a watermark?", a: "The timeline editor does not add a VideoGenEditor logo. The source clip may contain marks from the model provider. Check a sample before generating a full set of clips." },
    { q: "Can I release my lyric video commercially?", a: "Use music, lyrics and artwork you own or have permission to use. Check the selected model provider’s conditions and our [terms](/terms) before a commercial release." },
  ],
  related: ["/ai-music-video-generator", "/image-to-video", "/ai-shorts-generator", "/ai-video-editor", "/"],
};

export const musicVideo: ToolContent = {
  path: "/ai-music-video-generator",
  title: "AI Music Video Generator – Turn Your Song Into Video",
  description:
    "Make a music video from your track with AI. Attach the song, describe the scenes, and get visuals generated around your audio. See each clip's price first.",
  headline: ["Start With a Song.", "Build a Music Video."],
  intro: "Turn a verse or chorus into a music video. Add your track by URL in the studio, describe each scene and cut the clips together on the beat.",
  examples: [
    "A dancer spins on a rain-soaked rooftop. Each turn sends a ring of water across the floor. Blue twilight.",
    "Follow a night train across a valley. The camera rises above the carriage as the chorus begins.",
  ],
  comparison: {
    description: "Try the same visual idea for your chorus. Compare the pace of each camera move, then check audio inputs in the studio.",
    models: ["ltx-2-3-fast", "seedance-2-6", "happywan", "flux-3-1-video"],
  },
  preset: {
    modelId: LTX_23_FAST,
    placeholder: "Describe a scene for your track. Add the audio URL in the studio.",
  },
  howTo: {
    title: "How to make a music video from audio",
    steps: [
      {
        title: "Attach your audio",
        body: "Add your track by URL with the + button. Choose a section of up to 30 seconds: the intro, a verse, the chorus or the drop.",
      },
      {
        title: "Describe the scene",
        body: "Write the visuals and the energy: “Slow-motion dancer in a flooded warehouse, strobe light on the beat, blue and magenta haze.”",
      },
      {
        title: "Generate and assemble",
        body: "Make a clip for each section and line them up under the song in the [timeline editor](/edit). Need a shot to last longer? Use the [AI video extender](/ai-video-extender).",
      },
    ],
  },
  sections: [
    {
      title: "Let your track guide the scene",
      paragraphs: [
        "Plenty of tools cut stock footage to a beat. An audio-to-video model works differently: it generates new frames with your track as an input. LTX-2.3 Fast takes a single audio file and merges it with the video it makes. Wan 3.0, MiniMax H3 and Seedance 2.5 take reference audio alongside reference images and videos, which helps when you also want the artist to look the same in every scene.",
      ],
    },
    {
      title: "Ideas for AI music videos",
      bullets: [
        "Performance: the artist (from a reference photo) singing on a rooftop, a stage or a moving train.",
        "Story: a short narrative told across verse and chorus, one scene per section.",
        "Abstract: fluid shapes, particles and light that react to the rhythm.",
        "Animated: anime, claymation, watercolour or pixel-art worlds.",
        "Visualizer: a looping animation of your cover art, made with the [AI image to video](/image-to-video) tool.",
      ],
    },
    {
      title: "Keeping a full-length video coherent",
      paragraphs: [
        "Plan it like a director would. Write a one-line idea for each part of the song, and reuse the same character, colours and style words in every prompt. Upload a reference image of the artist or the main character so faces stay consistent. Make two or three versions of each section and keep the strongest. Then drop the full song into the [timeline editor](/edit), lay the clips over it and export. For words on screen, use the [lyric video generator](/lyric-video-generator).",
      ],
    },
    {
      title: "How much does an AI music video cost?",
      paragraphs: [
        "The price depends on the model, resolution and length of each clip. Start with a short section of the chorus to test the look, then check the estimate before generating longer shots. Compare your options in our guide to the [best AI video generators](/blog/best-ai-video-generators).",
      ],
    },
    {
      title: "Plan cuts around the beat of your song",
      paragraphs: [
        "At 120 beats per minute, a beat lasts half a second. In a song with four beats per bar, two bars take four seconds. That gives you a starting length for a chorus shot. For a slower verse, let the same shot run through four bars and cut when the next vocal phrase begins.",
        "Try one chorus with a cut on every downbeat. Then try holding the wide shot until the drummer hits a fill. Listen for which version gives the next close-up more impact. If the cut needs a few extra frames, [extend the shot](/ai-video-extender) before you change the timing of the track.",
      ],
    },
  ],
  useCases: {
    title: "Made for musicians and creators",
    items: [
      { title: "Release visuals", body: "A music video for YouTube on release day, without a production budget." },
      { title: "Short-form promo", body: "Vertical 9:16 clips of the hook for TikTok, Reels and Shorts." },
      { title: "Live show visuals", body: "Loops and backdrops for DJ sets and gigs." },
      { title: "Pitching a concept", body: "Show a director or a label your treatment as real moving images." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "Can AI make a music video from my song?",
      a: "Yes. Attach your track, describe the visuals, and an audio-to-video model generates a clip with your music on it. Make one clip per section and edit them together for the full video.",
    },
    {
      q: "Which model should I use?",
      a: "Start with LTX-2.3 Fast. It takes an audio file directly, and it's fast and cheap. For scenes with recurring characters, try Wan 3.0, MiniMax H3 or Seedance 2.5 with reference audio and a reference image.",
    },
    {
      q: "How long can each clip be?",
      a: "Audio-driven clips use up to 30 seconds of audio at a time. Clip length depends on the model; LTX-2.3 Fast makes clips of up to 20 seconds.",
    },
    {
      q: "Can I put the whole song under the video?",
      a: "Yes. Upload the full track (MP3, WAV, M4A and more) to the [timeline editor](/edit), arrange your clips over it, and export the finished video as an MP4.",
    },
    {
      q: "Do I own the music video?",
      a: "Your music stays yours. You can use the generated visuals under each model provider's terms, including on YouTube and streaming platforms.",
    },
    {
      q: "How can I make a music video from album artwork?",
      a: "Start with [image to video](/image-to-video). Pick one detail to animate, such as a reflection moving across a record sleeve. Keep the camera fixed and add the original lettering separately if it needs to stay exact. Trim the motion into a loop for the instrumental passages.",
    },
  ],
  related: ["/lyric-video-generator", "/image-to-video", "/ai-video-extender", "/"],
};

export const videoExtender: ToolContent = {
  path: "/ai-video-extender",
  title: "AI Video Extender – Make Any Video Longer",
  description:
    "Clip ends too soon? Make a video longer with AI. Add new seconds past the last frame that match the scene, light and motion. Works on real footage too.",
  headline: ["Extend Your Video.", "Keep the Shot Going."],
  intro: "Describe what happens after the last frame. Attach your clip in the studio and compare continuations for movement, lighting and timing.",
  examples: [
    "Continue the drive into the tunnel. Keep the same speed as the headlights sweep across the walls.",
    "Continue the slow pan across the lake. A small boat enters from the left as the mist lifts.",
  ],
  comparison: {
    description: "Attach your original clip in the studio. Compare the first new frames for changes in direction, camera speed and light.",
    models: ["seedance-2-5", "happywan", "seedance-2-6", "seedance-2-5-flash"],
  },
  preset: {
    modelId: SEEDANCE_25,
    settings: { operation: "extend" },
    placeholder: "Describe what happens next. Attach your original clip in the studio.",
  },
  howTo: {
    title: "How to extend a video with AI",
    steps: [
      {
        title: "Add your video",
        body: "Upload the clip (MP4, MOV, WebM and more) or paste a link. The extender opens with Seedance 2.5 in Extend mode.",
      },
      {
        title: "Describe what happens next",
        body: "Continue the action: “The car keeps driving into the tunnel, headlights sweeping the walls.” Or leave it blank and let the model carry on naturally.",
      },
      {
        title: "Generate and repeat",
        body: "Generate the extension. To go longer still, extend the new clip, a few seconds at a time.",
      },
    ],
  },
  sections: [
    {
      title: "Two ways to extend a video",
      bullets: [
        "Seedance 2.5 in Extend mode continues the clip past its original ending and keeps subjects and style consistent. It's the default here.",
        "Gemini Omni Flash 1.2 extends a scene by 3 to 10 seconds at a time, with output up to 4K, at the same per-second price as a new clip.",
      ],
      paragraphs: [
        "Switch models from the model picker and your prompt and video come along. If you'd rather change what's in the clip than add to it, switch Seedance to Edit mode or open the [AI video editor](/ai-video-editor).",
      ],
    },
    {
      title: "When to add a few more seconds",
      bullets: [
        "A generated clip ends before the movement does.",
        "Your B-roll is a few seconds shorter than the voice-over.",
        "A loop needs to hold a little longer before you cut away.",
        "A social edit needs more time on the final shot for text or a call to action.",
        "You want to grow a short AI shot into a longer scene for a story or a music video.",
      ],
    },
    {
      title: "Tips for smooth extensions",
      paragraphs: [
        "Describe what happens next in the same scene. The smoothest extensions keep the camera moving the same way at the same speed. Big changes, like a new location or a hard cut, work better as a separate shot made with [text to video AI](/text-to-video). Extend in small steps and check each one. Steering a story a few seconds at a time is far easier than doing it in one long jump.",
      ],
    },
    {
      title: "Smooth the transition between clips",
      paragraphs: [
        "Watch the last second of the source and the first second of the extension together. Follow one point, such as a boat's bow. If the boat slows down at the join, describe its speed and direction in the continuation prompt. Try “The boat keeps crossing left to right at walking speed. The camera stays on the pier.”",
        "If the source ends in a fade or a whip pan, trim back to a clear frame in the [video editor](/edit) and extend from there. Check the join with sound off first. Then listen for a change in background noise.",
      ],
    },
  ],
  useCases: {
    title: "Where extra footage helps",
    items: [
      { title: "Editors", body: "Fill a gap in the timeline without a reshoot or slowing the footage down." },
      { title: "AI video creators", body: "Grow a great 5-second generation into a full scene." },
      { title: "Musicians", body: "Stretch a shot to fit a section of the song, alongside the [AI music video generator](/ai-music-video-generator)." },
      { title: "Marketers", body: "Add breathing room at the end of an ad for a logo or an offer." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "How do I make a video longer with AI?",
      a: "Add your clip as the input video, describe what happens next, and generate. The AI adds new frames after the last one. Run it again on the result to keep going.",
    },
    {
      q: "How much longer can I make a video?",
      a: "Each extension adds a few seconds. Gemini Omni Flash 1.2 adds 3 to 10 seconds per extension. With Seedance 2.5 you can keep extending the newest clip.",
    },
    {
      q: "Can I extend a real (non-AI) video?",
      a: "Yes. Any clip you upload or link to works. Steady shots with clear motion give the best results.",
    },
    {
      q: "How do I add my video?",
      a: "Drop the file onto the prompt box or pick it with the + button, and it uploads to your workspace. MP4, MOV, WebM, MKV, AVI, MPEG, OGG and 3GP all work. You can also paste a link to a video that's already online.",
    },
    {
      q: "Should I extend a video or slow it down?",
      a: "Extend the shot when you need new action, such as a boat reaching the dock. Slow motion stretches the action already in the clip. If you only need extra reading time for an end card, holding the final still may be enough.",
    },
  ],
  related: ["/ai-video-editor", "/text-to-video", "/image-to-video", "/"],
};

export const videoEditor: ToolContent = {
  path: "/ai-video-editor",
  title: "AI Video Editor Online – Edit Video With a Prompt",
  description:
    "Edit video by describing the change. Swap the sky, restyle a scene, add a sign or remove a distraction, right in your browser with Seedance, Wan and Gemini.",
  headline: ["Edit Your Video.", "Describe the Change."],
  intro: "Change the background, remove an object or restyle a shot with a prompt. Attach your clip in the studio and compare the edits side by side.",
  examples: [
    "Replace the grey sky with a golden sunset. Keep the red car, road and camera movement unchanged.",
    "Add light snow to the cliffs. Leave the road clear and keep the sea visible.",
  ],
  comparison: {
    description: "Use one clip and the same edit instructions. Compare the details you asked to change and check that everything else stays in place.",
    models: ["seedance-2-5", "happywan", "seedance-2-6", "muse-video-2"],
  },
  preset: {
    modelId: SEEDANCE_25,
    settings: { operation: "edit" },
    placeholder: "Describe the change you want. Attach your clip in the studio.",
  },
  howTo: {
    title: "How to edit a video with AI",
    steps: [
      {
        title: "Attach your clip",
        body: "Upload your clip or paste a link. The editor opens with Seedance 2.5 in Edit mode.",
      },
      {
        title: "Describe the edit",
        body: "Say what changes and what doesn't: “Replace the grey sky with a golden sunset; keep the people and the car unchanged.”",
      },
      {
        title: "Generate and compare",
        body: "Generate the edit, compare it with the original in your gallery, and tweak the wording if it needs it.",
      },
    ],
  },
  sections: [
    {
      title: "What you can do with an AI video editor",
      bullets: [
        "Change the setting: a new background, different weather, another season or time of day.",
        "Restyle it: turn footage into anime, claymation, watercolour or a film look.",
        "Add or remove things: a product in someone's hand, a sign on a wall, or something distracting taken out of frame.",
        "Add text to a video: titles, signs and short captions written into the scene itself.",
        "Change how a subject looks, such as an outfit, hair colour or material, while the motion stays the same.",
        "Keep a clip going: switch to Extend mode, or use the [AI video extender](/ai-video-extender).",
      ],
    },
    {
      title: "Models for editing video",
      paragraphs: [
        "[Seedance 2.5](/models/seedance-2-5) is built for precise edits that leave the rest of the shot alone, and switches between Edit and Extend with one setting. [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) edits and extends video with output up to 4K, and can take reference images while editing. Wan 3.0, MiniMax H3 and FLUX 3 Video take video as input for video-to-video restyling: your footage sets the motion and your prompt sets the new look.",
        "For a first pass in Seedance, attach the shot as the Input video and check that Edit is selected under the clip. Duration switches to Auto to follow your footage. Try the 480p preset to check the motion before spending credits on a higher resolution. If you need a specific detail, such as the pattern on a jacket, try Gemini with a clear reference photo of that detail.",
      ],
    },
    {
      title: "Replace a background without a green screen",
      paragraphs: [
        "Start with a single shot where you can see the outline of the subject. In a product demo, decide where the new background should begin. Keeping the original tabletop and replacing just the wall behind it gives the product a surface to sit on and preserves its contact shadow.",
        "Describe where the light comes from and how sharp the background should be. If your presenter is in focus and the room is blurry, ask for a softly blurred room lit from the same side. Play through the moment they turn their head or raise a hand. If the old room shows around their hair, try a simpler backdrop with less contrast.",
      ],
    },
    {
      title: "How to add text to a video with AI",
      paragraphs: [
        "Describe the text and where it should sit in the scene: “Add the words ‘Grand Opening’ in gold letters on the shop window.” AI-rendered text works best for short phrases of two to six words. For subtitles and long captions, use the caption track in the [timeline editor](/edit) instead. Save AI edits for text that should look like part of the world.",
      ],
    },
    {
      title: "Prompt edits and a timeline, side by side",
      paragraphs: [
        "Prompt editing is for the jobs that used to need VFX: replacing skies, restyling shots, adding objects. For everything else, there's a regular [timeline editor](/edit) built in, where you trim and reorder clips, add captions and music, and export an MP4 in 16:9, 9:16 or 1:1. If you need multi-track compositing or colour grading, keep your pro editor for that. Starting from nothing? Generate footage first with [text to video AI](/text-to-video) or the [AI image to video](/image-to-video) tool.",
      ],
    },
    {
      title: "Cut a before-and-after Reel",
      paragraphs: [
        "For a six-second edit of the coastal drive, use the moment the car passes a bend as your cut. Add the original clip and the sunset version to a 9:16 project in the [timeline editor](/edit). Keep the first three seconds of the original. Trim the edited clip to start at the same bend and play for the next three seconds. The car should keep moving forward as the light changes.",
        "For landscape footage, select the clip and try Fill to cover the vertical frame. If that crops out the car or the sun, choose Fit to show the whole shot. Use the same setting on both clips, add a short caption and preview the cut before exporting your MP4. To make a vertical clip from a script, start with the [AI Shorts generator](/ai-shorts-generator).",
      ],
    },
    {
      title: "Edit one part of a longer video",
      paragraphs: [
        "Suppose a shop sign needs changing in the middle of a walking tour. Find the first frame where the sign enters view and the last frame where it appears. Keep a short margin on both sides when you prepare that section for the AI edit.",
        "Describe the replacement sign and the details to preserve, including the window reflections and the walking pace. Put the edited clip back in the [timeline editor](/edit). Compare it with the original at both joins. If the colour shifts at the cut, move the join to a moment when a passer-by briefly fills the frame.",
      ],
    },
  ],
  useCases: {
    title: "Popular edits",
    items: [
      { title: "Social content", body: "Restyle one clip into several looks and A/B test them on Reels and TikTok." },
      { title: "Ads and product placement", body: "Put your product into existing footage. See the [AI UGC video generator](/ai-ugc-video-generator)." },
      { title: "Fixing shots", body: "Swap a dull sky, change the season, or remove something that shouldn't be there." },
      { title: "Creative projects", body: "Turn live action into animation for music videos and shorts." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "What is an AI video editor?",
      a: "It's a tool that edits footage from written instructions. Instead of masking and keyframing, you describe the change and a video model generates the edited clip.",
    },
    {
      q: "Can I edit a video I shot on my phone?",
      a: "Yes. Upload it straight from your phone or computer (MP4 and MOV both work). Short, steady clips give the cleanest results.",
    },
    {
      q: "Can I add text to a video?",
      a: "Yes, two ways. For text that's part of the scene, like a sign or a title on a wall, put the words in quotes in your prompt and say where they go. For subtitles and captions, use the [timeline editor](/edit).",
    },
    {
      q: "Is there a length limit for editing?",
      a: "It depends on the model. Most AI edits work on short clips, so split longer footage into shots, edit them one at a time, and join them again in the timeline editor.",
    },
    {
      q: "Can I remove an object from a video if someone walks in front of it?",
      a: "You can try. Identify the object by its position, describe what should appear behind it and say who should stay in the shot. Check the frames just before and after the person passes. If the object is hidden for most of the clip, try editing only the section where it is visible.",
    },
    {
      q: "Why did my video change more than I asked for?",
      a: "Broad instructions like “make it cinematic” can change the lighting, colours and framing together. Start again from the original clip and name one change, such as “warm the light on the wall behind the singer”. If the camera angle or expression matters, say so in the same prompt.",
    },
    {
      q: "What’s the difference between an input video and a reference video?",
      a: "Choose Input video when you want to edit that exact shot. A reference video guides a new generation, for example by showing how a dancer moves. If you want to keep the original take and change the dancer’s outfit, use Input video and choose Edit.",
    },
    {
      q: "How do I keep a product label or logo readable during an AI edit?",
      a: "Ask for changes around the product and check the lettering at full size, especially when the product turns. AI can redraw small letters even when the prompt asks to preserve them. If the wording must be exact, keep the original close-up and use the edited footage for the wider shots.",
    },
    {
      q: "Which video formats can I upload to the online editor?",
      a: "Sign in and select a workspace to upload a clip. The studio accepts MP4, MOV, WebM, MKV, AVI, MPEG, OGG and 3GP files. Individual models can have additional input limits. If a file fails, try exporting a short MP4 of just the shot you want to edit.",
    },
    {
      q: "Can I keep my original voice-over after changing a scene?",
      a: "Keep a copy of the narration as its own audio track. Use the edited picture for the same stretch of time and check a visible cue, such as the moment the speaker points to a sign. Listen for doubled speech before you export.",
    },
  ],
  related: ["/ai-video-extender", "/text-to-video", "/image-to-video", "/ai-ugc-video-generator"],
};

export const ugcVideo: ToolContent = {
  path: "/ai-ugc-video-generator",
  title: "AI UGC Video Generator – Creator-Style Ads From a Photo",
  description:
    "Make UGC-style video ads with AI. Turn a product photo and a short brief into 9:16 creator-style clips for TikTok, Reels and Shorts. No shoot, no shipping.",
  headline: ["Create UGC Ads.", "Test Different Hooks."],
  intro: "Turn a product photo and a short brief into a creator-style video ad. Test an unboxing, a demonstration or a reaction in vertical 9:16.",
  examples: [
    "Vertical phone video. A creator unfolds a compact travel bag at a kitchen table, then slides it into a drawer.",
    "Handheld close-up. A runner takes the bottle from a backpack and flips the cap open with one hand.",
  ],
  comparison: {
    description: "Try one product brief across several models. Compare the opening gesture, hand movements and how clearly the product appears.",
  },
  preset: {
    modelId: SEEDANCE_25,
    placeholder: "Describe the opening shot. Add your product photo in the studio.",
  },
  howTo: {
    title: "How to make an AI UGC ad",
    steps: [
      {
        title: "Upload your product",
        body: "Add a clean product photo as a reference image so the product looks right in every shot.",
      },
      {
        title: "Write the brief",
        body: "Describe the person, the place and the moment: “Handheld phone video, a young man in a gym tastes the drink and nods, natural light.”",
      },
      {
        title: "Generate variations",
        body: "Choose 9:16, try several hooks and settings, and send the best ones to your ad account for testing.",
      },
    ],
  },
  sections: [
    {
      title: "Test variations of the same ad",
      paragraphs: [
        "UGC works because it feels real and belongs in the feed. The problem is volume: you need lots of hooks to find a winner, and hiring a creator for every test is slow and expensive. With AI you can try dozens of hooks, settings and audiences first, then put real budget behind the ideas that work. Seedance 2.5 is our pick for ads: it follows detailed briefs, keeps your product consistent from a reference image, and makes clips of up to 30 seconds.",
      ],
    },
    {
      title: "UGC ad formats you can generate",
      bullets: [
        "Unboxing: hands open the package and reveal the product.",
        "Try-on or demo: the product in use at home, at the gym, in the office or outdoors.",
        "Reaction hook: a surprised or delighted first reaction in the first two seconds.",
        "Before and after: use a first and a last frame to show the change.",
        "Product in scene: your product added to lifestyle footage with the [AI video editor](/ai-video-editor).",
        "Hero spin: a rotating product shot made with the [AI image to video](/image-to-video) tool.",
      ],
    },
    {
      title: "Prompts that look like real UGC",
      bullets: [
        "Say “handheld phone video”, “selfie angle” or “filmed on an iPhone” for that casual, unpolished look.",
        "Use natural light and everyday places: kitchens, bathrooms, cars, gyms.",
        "Open with the hook. Put the most interesting moment at the start of the prompt.",
        "Turn on native audio and describe the background sound for extra realism.",
        "Use the same product photo as the reference in every variation.",
      ],
    },
    {
      title: "Keep product claims accurate",
      paragraphs: [
        "Generate fictional people, never real creators or celebrities, and don't show your product doing things it can't really do. Many ad platforms ask you to label AI-generated content, so check each network's policy before you publish.",
      ],
    },
    {
      title: "Plan a 15-second product demo for a vertical ad",
      paragraphs: [
        "Give the viewer one question to answer. For a folding travel bag, try “Will it fit in a desk drawer?” Open with the folded bag by the drawer. Spend the middle of the clip showing the bag opening, then cut back to the bag being put away.",
        "Use real footage for a size or performance claim. You can build the opening and closing shots from [product photos](/ai-product-video-generator) and assemble the sequence in the [timeline editor](/edit). Watch the ad without sound to see whether the demonstration answers the opening question.",
      ],
    },
  ],
  useCases: {
    title: "Who uses AI UGC ads",
    items: [
      { title: "DTC and e-commerce brands", body: "Test new hooks and angles every week without new shoots." },
      { title: "Performance agencies", body: "Deliver more creative variations per client, faster." },
      { title: "App marketers", body: "Show the lifestyle around an app with creator-style scenes." },
      { title: "Small businesses", body: "Make social ads without a video budget." },
    ],
  },
  faqs: [
    PRICING_FAQ,
    {
      q: "What is an AI UGC video generator?",
      a: "It's a tool that makes videos in the style of user-generated content (handheld, casual, creator-led) from a text brief and your product images, for use in social ads.",
    },
    {
      q: "Will my product look accurate?",
      a: "Add a clear product photo as a reference image. Seedance 2.5, Wan 3.0 and MiniMax H3 use reference images to keep products consistent. Still, check small details like logos and label text before you publish.",
    },
    {
      q: "What size are the videos?",
      a: "Choose 9:16 for TikTok, Reels and Shorts, 1:1 or 4:3 for feeds, or 16:9 for YouTube. The sizes on offer depend on the model.",
    },
    {
      q: "Can the person in the video speak?",
      a: "Yes. Models with native audio generate background sound and spoken lines you write in the prompt. [HeyGen Video 1.0](/models/heygen-video-1-0) is built for exactly this: put the line in quotes and the person says it, lips in sync. For a long, exact script, record a voice-over and add it in the [timeline editor](/edit).",
    },
    {
      q: "How can I test two openings for the same UGC ad?",
      a: "Keep the demonstration, ending and running time identical. Start one version with the problem and the other with the product in use. Compare how many viewers reach the demonstration in each version before you change the rest of the ad.",
    },
  ],
  related: ["/image-to-video", "/ai-video-editor", "/text-to-video", "/"],
};

export const workflows: ToolContent[] = ([
  {
    "path": "/ai-video-generator-with-sound",
    headline: ["Generate Video.", "Hear the Action."] as const,
    how: "Plan a shot with synchronized sound",
    comparison: {
      description: "Compare the moment the cup touches the counter. Enable audio in the studio and listen for the clink in each take.",
      models: ["seedance-2-6", "kling-video-4-0", "happywan", "gemini-omni-flash-1-2"] as const,
    },
    "title": "AI Video Generator with Sound",
    "model": "seedance-2-5",
    "intro": "Plan dialogue, ambient noise and sound effects in a single shot. Choose a model with native audio and check its audio control before generating.",
    "prompt": "A ceramic cup touches a wooden counter. A single clear clink, then quiet room tone. Close shot, camera still.",
    "setup": "Start with one audible event",
    "setupBody": "Describe its source and the instant it should happen. A visible impact is easier to check than background music.",
    "review": "Test the timing",
    "reviewBody": "Play the result at half speed and listen for the clink as the cup touches the counter. If it drifts, shorten the action or replace the sound in the editor.",
    "q": "Can I use an exact voice recording?",
    "a": "For precise narration, keep the recording as a separate track in the [timeline editor](/edit). For visuals driven by a song, use the [music video generator](/ai-music-video-generator).",
    "guides": [
      {
        title: "Balance dialogue and background sound",
        paragraphs: [
          "Start with where the microphone would be. From the counter in a café you can hear the barista clearly, a grinder behind her and traffic outside. Give the speaker one short line, leave a pause and say which sound comes next.",
          "Try “Medium shot at a quiet café counter. The barista looks up and says ‘One oat latte?’ She waits for a nod, then sets down a cup. A soft tap on wood. Traffic is faint behind the closed window.”",
        ],
      },
      {
        title: "Check the timing of each sound",
        paragraphs: [
          "Check the first and last visible sounds separately. If both are late by the same amount, listen to the downloaded file through the device speakers to rule out a playback delay. If only the last sound drifts, try a shorter shot. This [audio timing test](/blog/ai-video-sound-test) uses a clap to make the offset easier to spot.",
        ],
      },
    ],
    "question": {
      q: "How do I stop background noise from covering dialogue?",
      a: "Ask for a quiet location and put any loud effects in a pause between lines. In the café example, let the grinder start after the order. If you already have a clean recording, lower the clip volume in the [editor](/edit) and use your recording for the speech.",
    },
    "second": "A station clock ticks beneath soft rain. A train whistle fades in the distance."
  },
  {
    "path": "/4k-ai-video-generator",
    headline: ["Draft Your Shot.", "Render in 4K."] as const,
    how: "Plan a 4K video without wasting credits",
    comparison: {
      description: "Compare fine textures on a short draft. Select 4K for each final take in the studio and check the updated estimate.",
      models: ["gemini-omni-flash-1-2", "ltx-2-5-fast", "seedance-2-6", "flux-3-1-video"] as const,
    },
    "title": "4K AI Video Generator",
    "model": "gemini-omni-flash-1-2",
    "intro": "Create a high-resolution clip with Gemini Omni Flash. Draft the camera move at a lower resolution, then select a supported 4K output size in the studio.",
    "prompt": "Macro shot of frost forming on a dark pine needle, steady camera, soft side light revealing individual crystals.",
    "setup": "Frame for the final display",
    "setupBody": "Pick the final aspect ratio before testing. Use fine textures at the center and edge to spot smearing.",
    "review": "Inspect the delivered file",
    "reviewBody": "Check the downloaded dimensions and view at full size. Regeneration can change the composition, so compare the new take with the draft.",
    "q": "Does choosing a 4K model automatically generate 4K?",
    "a": "No. Check the selected output size and its price. The [model table](/models) lists maximum resolution and minimum price separately.",
    "guides": [
      {
        title: "When does a 4K AI video make a difference?",
        paragraphs: [
          "A wide shot of a tiled roof, a forest or a shelf of small products gives you fine detail to inspect. A close-up against a soft background may look much the same at 1080p. Compare a short section at the size your audience will actually see it before rendering the rest of a sequence.",
          "Extra pixels also give you room to reframe. A 3840 × 2160 landscape clip contains enough pixels for a central 1080 × 1920 portrait crop. Check the entire move before you crop. A subject near the edge of the wide shot can disappear from the vertical version.",
        ],
      },
      {
        title: "How to compare 4K generation with upscaling",
        paragraphs: [
          "Upscaling starts with a finished clip and enlarges its frames. Generating again at 4K creates another take. If a specific smile or camera move matters, save the original before trying another render. Use the [4K model comparison](/blog/4k-video-models) to test fine lines in motion.",
        ],
      },
    ],
    "question": {
      q: "Why does my 4K video look soft after export?",
      a: "Compare the downloaded generation with your exported edit. Check the dimensions of both files, then pause on a still object in each. If only the export looks soft, review the timeline size, cropping and compression before paying for another generation.",
    },
    "second": "A fixed wide shot of a harbor at dawn with fine rigging against pale sky and small ripples."
  },
  {
    "path": "/ai-animation-generator",
    headline: ["Animate a Sketch.", "Direct the Action."] as const,
    how: "Animate a character in three steps",
    comparison: {
      description: "Compare the same gesture across models. Watch the silhouette, facial expression and texture from the first frame to the last.",
    },
    "title": "AI Animation Generator",
    "model": "seedance-2-5",
    "intro": "Animate a drawing or describe an original character. Build a short scene around one readable gesture and carry a reference frame into the next shot.",
    "prompt": "A tiny clay gardener in yellow boots pulls up a carrot and tumbles backward. Locked wide shot, handmade stop-motion look.",
    "setup": "Draw a clear silhouette",
    "setupBody": "Keep the hands visible and leave empty space in the direction of movement. Add your artwork as the first frame.",
    "review": "Check the pose change",
    "reviewBody": "Pause at the beginning, middle and end. If the shape changes unexpectedly, simplify the gesture and reuse the original drawing.",
    "q": "How can I turn a sketch into a looping clip?",
    "a": "Start with [image to video](/image-to-video) and describe a motion that returns to the starting pose. Trim the seam where the two poses match.",
    "guides": [
      {
        title: "How to animate a character drawing",
        paragraphs: [
          "Choose a pose that makes the next movement easy to read. For a gardener pulling a carrot, show both hands gripping the leaves and both boots planted on the soil. A drawing with the arms hidden behind the body gives the model less information about how the hands should move.",
          "Give the action a beginning, a moment of effort and a release. Try “The gardener bends both knees, leans back and tugs. The carrot pops free. The gardener lands sitting down, still holding the leaves.” Keep the camera wide enough to see the landing.",
        ],
      },
      {
        title: "Match the style across scenes",
        paragraphs: [
          "Reuse the original character art with [image to video](/image-to-video). Pick two or three features to carry between shots, such as clay fingerprints, yellow boots and soft shadows. If the next scene turns glossy, check the lighting and material words in the new prompt before changing the character design.",
        ],
      },
    ],
    "question": {
      q: "How do I get a hand-drawn look from a text prompt?",
      a: "Describe the marks you want to see. Try uneven pencil outlines, flat blocks of colour and visible paper grain. Start with a small action like blinking or waving, then pause on the moving hand to check whether the line weight stays consistent.",
    },
    "second": "A folded paper bird opens its wings once and settles on a teal branch. Cut-paper shadows."
  },
  {
    "path": "/ai-shorts-generator",
    headline: ["Make AI Shorts.", "Test Your Opening."] as const,
    how: "Plan a vertical Short in three steps",
    comparison: {
      description: "Set the frame to 9:16 in the studio. Compare how quickly each take reveals the subject and how much space it leaves for captions.",
    },
    "title": "AI Shorts Generator",
    "model": "seedance-2-5",
    "intro": "Create vertical clips for YouTube Shorts and Reels. Select 9:16 in the studio and plan the opening frame, reveal and ending before generating.",
    "prompt": "Vertical 9:16 overhead shot. A hand lifts a blue bowl to reveal a tiny cake. Keep the cake centered and the lower third clear.",
    "setup": "Open with movement",
    "setupBody": "Begin close to the action. Leave the right edge and bottom clear for player controls and captions.",
    "review": "Build the cut",
    "reviewBody": "Make the reveal a separate clip if it needs more time. Join the takes on a 9:16 timeline and check the result on a phone.",
    "q": "Can I reuse a landscape clip?",
    "a": "Crop a copy in the [editor](/edit) and watch the edges throughout the shot. Regenerate vertically if the subject leaves the frame.",
    "guides": [
      {
        title: "A 15-second YouTube Shorts storyboard",
        paragraphs: [
          "Give the first two seconds a clear question. A blue bowl wobbles on an empty table. From two to six seconds, a hand lifts the bowl and reveals a tiny birthday cake. Spend the next five seconds on a close-up as a single candle lights. For the final four seconds, lower the bowl until it fills the screen.",
          "Make the reveal and the candle close-up as separate [text to video shots](/text-to-video). Use the same table colour, cake decoration and light direction in both. Trim the takes to those timings once you can see them together.",
        ],
      },
      {
        title: "How to make a vertical video loop smoothly",
        paragraphs: [
          "Use an object that briefly covers the camera. End one take as the blue bowl fills the frame. Start the next with the same blue surface moving away. In the [timeline editor](/edit), move the cut to the point where the colour and direction match, then play the join twice without sound.",
        ],
      },
    ],
    "question": {
      q: "Where should captions go in a YouTube Short or Reel?",
      a: "Preview the vertical video on a phone with the player controls visible. Put the words above the bottom controls and away from the icons on the right. If a caption hides the reveal, move it earlier or shorten the line.",
    },
    "second": "A red umbrella pops open in the middle of a gray crowd. Overhead view, vertical frame."
  },
  {
    "path": "/ai-product-video-generator",
    headline: ["One Product Photo.", "Multiple Ad Shots."] as const,
    how: "Turn a product photo into a video ad",
    comparison: {
      description: "Add your product photo in the studio. Check the label, shape and color as the light moves across the product.",
    },
    "title": "AI Product Video Generator",
    "model": "seedance-2-5",
    "intro": "Turn a product photograph into a short ad. Use the photo as the starting frame, then direct light and camera movement around the product.",
    "prompt": "Slow push toward the uploaded perfume bottle. A narrow stripe of sunlight travels across the stone base. Keep the bottle and label still.",
    "setup": "Choose a reference photo",
    "setupBody": "Use a clean background, a level horizon and a readable label. Leave a margin around the product for the camera move.",
    "review": "Check brand details",
    "reviewBody": "Compare the first and last frames with the original. Add text and prices as separate layers to keep them legible.",
    "q": "How can I show someone using the product?",
    "a": "Make a separate demonstration shot with the [UGC video generator](/ai-ugc-video-generator). Cut back to the original product photo for the closing frame.",
    "guides": [
      {
        title: "Plan three shots from one photo",
        paragraphs: [
          "Start with a full view that shows the shape of the product. For a perfume bottle, keep the camera still while a reflection travels along the glass. Make a second shot from a close crop of the cap to show the finish. End with the original photo and space for the offer.",
          "If you only have a front view, a full rotation asks the model to invent the back of the bottle. Use a small push towards the label or a moving reflection instead. For a side view, start another [image to video clip](/image-to-video) from a photograph of that side.",
        ],
      },
      {
        title: "Check the packaging in motion",
        paragraphs: [
          "Pause where the light crosses the label. Look at the smallest letters, the cap seam and the shape of the base. Check the product colour beside the source photo. If the fine print changes, cut to a still of the actual package for the shot where viewers need to read it.",
        ],
      },
    ],
    "question": {
      q: "Can I make square and vertical ads from the same photo?",
      a: "Yes. Prepare a square crop for the feed and a tall crop for [Shorts and Reels](/ai-shorts-generator). Keep the whole package in both, including its shadow. Leave clear space for the offer so you can position it separately in each edit.",
    },
    "second": "A soft reflection sweeps across the face of a stationary watch on navy linen."
  },
  {
    "path": "/cinematic-ai-video-generator",
    headline: ["Direct the Camera.", "Compare Film Looks."] as const,
    how: "Build a cinematic shot in three steps",
    comparison: {
      description: "Try the same camera direction on each model. Compare tracking speed, foreground motion and how the light changes during the shot.",
      models: ["kling-video-4-0", "seedance-2-5", "happywan", "gemini-omni-flash-1-2"] as const,
    },
    "title": "Cinematic AI Video Generator",
    "model": "kling-video-4-0",
    "intro": "Direct a film-style shot using framing, lens movement and lighting. Begin with a single camera move and a clear destination.",
    "prompt": "Low tracking shot following a bicycle through a wet alley. The rider passes beneath one amber streetlamp and exits into cool blue dawn.",
    "setup": "Pick a camera path",
    "setupBody": "Specify what stays fixed in the frame. For a tracking shot, give the camera and subject the same direction and speed.",
    "review": "Review the background",
    "reviewBody": "Watch straight edges and shadows as the camera passes. If they bend, shorten the travel distance or switch to a fixed camera.",
    "q": "How do I keep lighting consistent across cuts?",
    "a": "Carry the same light direction and color description into each [text to video](/text-to-video) prompt. Use a reference still when available.",
    "guides": [
      {
        title: "Choose a camera move",
        paragraphs: [
          "A tracking shot travels with the subject. Ask the camera to stay level with a cyclist while the shopfronts pass behind. A dolly-in moves closer. Try starting across the street and ending on the cyclist’s hand gripping the brake. A pan stays in one place and turns to follow the rider past the camera.",
          "Give each shot one job. Track the rider to establish speed, push towards the brake to build tension or pan past the rider to reveal where the street leads. The [Seedance and Kling camera test](/blog/seedance-vs-kling) shows how to compare two takes of the same movement.",
        ],
      },
      {
        title: "How to match two shots across a cut",
        paragraphs: [
          "If the bicycle exits to the right in the wide shot, let it enter the next frame from the left and continue right. Cut as a wheel passes a doorway or a lamp post. That shared landmark helps the viewer follow the rider even when the camera moves closer.",
        ],
      },
    ],
    "question": {
      q: "Why does my cinematic video feel like a still image zooming in?",
      a: "Put something close to the lens and something far away. Ask the camera to move sideways past a fence with a distant skyline behind it. The fence should cross the frame faster than the skyline. That difference in movement gives the shot depth.",
    },
    "second": "Slow dolly toward a lighthouse window, sea mist crossing the foreground, warm light inside."
  }
]).map(w => {
  const model = modelPageBySlug(w.model)!;
  return {
    path: w.path, title: w.title + " | VideoGenEditor", headline: w.headline, intro: w.intro, description: w.intro,
    preset: { modelId: model.id, placeholder: w.prompt }, examples: [w.prompt, w.second] as const, comparison: w.comparison,
    howTo: { title: w.how, steps: [
      { title: w.setup, body: w.setupBody },
      { title: "Generate a draft", body: `Start with [${model.name}](/models/${model.slug}). Try this prompt in the box above. “${w.prompt}” Check the settings and estimated cost before generating.` },
      { title: w.review, body: w.reviewBody },
    ] },
    sections: w.guides,
    useCases: { title: "From first take to final cut", items:[
      {title:"Compare takes", body:"Keep the prompt fixed and change one setting at a time. Check the [model directory](/models) for supported formats."},
      {title:"Finish your clip", body:"Trim the take and add captions in the [timeline editor](/edit), then export an MP4."},
    ] },
    faqs: [{ q: w.q, a: w.a }, PRICING_FAQ, w.question],
    related: ["/text-to-video", "/image-to-video", "/ai-video-editor"],
  };
});

/** Every tool page, so the studio can open with the preset of the page a visitor came from. */
export const tools = [home, imageToVideo, textToVideo, lyricVideo, musicVideo, videoExtender, videoEditor, ugcVideo, ...workflows];
