import { lyricCost } from "./lyric-pricing";
import { LIMITS } from "@/lib/editor/timeline";

type Guide = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: { heading: string; text: string[] }[];
  faqs: { q: string; a: string }[];
};

const guides: Guide[] = [
  {
    slug: "how-to-make-a-lyric-video",
    title: "How to Make a Lyric Video with AI",
    description: "Practice on a six-second chorus. Plan the shot, place two caption cues and check the timing before assembling your full lyric video.",
    intro: "Pick two lines you can sing in one breath each. A short test tells you whether the background leaves room for the words, whether the type is large enough and whether your cues land on the vocal. Fixing those three things takes much less time before you lay out a full song.",
    sections: [
      { heading: "Plan the shot around the longest line", text: [
        "Play the [sunset example](/lyric-video-generator#lyric-examples). The lake moves below the words. If the first line stretched farther, it would still fit because the camera stays wide. Use your longest line as the test, even if it comes much later in the song.",
        "Describe a subject, a single movement and a clear area. Try a train window at dusk with the landscape moving along the lower edge. Ask for the background alone so the lettering stays editable.",
      ] },
      { heading: "Put two cues on a six-second timeline", text: [
        "Import the shot and your recording into the [editor](/edit). If you already hear the song in the generated shot, set its volume to zero. Keep the full recording as your timing reference.",
        "For a practice take, place the first line at 0.40 seconds and the next at 2.90. The first duration is 2.50 seconds. If the second phrase ends at 5.70, use 2.80 seconds for that line. This leaves a brief pause before the cut. Use your own vocal entrances for the real take.",
        "Select Add text at playhead, paste the first line and enter the start and duration. Repeat for the second. Play both cues from the beginning so you can hear the transition.",
      ] },
      { heading: "Carry the test into the full song", text: [
        "Keep the same text size through the verse. If one line needs much smaller text, split it at a natural pause instead. Reuse the chorus background, but listen for a held note or an extra pickup before copying the earlier timings.",
        "Export a test and watch it on your phone. Check the words once muted, then listen without watching the timeline. A cue that looks correct in the editor can still feel late when you hear the singer.",
      ] },
    ],
    faqs: [
      { q: "Do I need one generation per line?", a: "No. A single background can carry several timed text clips. Change the scene when the arrangement or meaning changes." },
      { q: "Should I write the words in the video prompt?", a: "For lyrics that must be spelled exactly, keep the words in the editor. This also lets you correct a single line without paying for a new scene." },
    ],
  },
  {
    slug: "best-ai-lyric-video-generators",
    title: "AI Lyric Video Makers Compared for Four Workflows",
    description: "Choose a lyric video maker for automatic transcription, manual timing, an existing recording or custom AI backgrounds.",
    intro: "The best choice depends on what you already have. A singer with a finished mix and no lyric sheet has a different problem from a label with approved words and no footage. This comparison uses the providers’ published workflows. It is not a benchmark of transcription accuracy.",
    sections: [
      { heading: "When you need a first transcript", text: [
        "[HeyGen](https://www.heygen.com/en-in/tool/lyric-video-maker) describes word-level timestamps and automatic line grouping. Start here if typing out the track would take most of your time. Check a section with doubled vocals before committing to a full song.",
        "[VEED](https://www.veed.io/create/lyric-video-maker) offers automatic subtitles alongside manual text entry. That combination is useful if you already have a performance video and want to correct the words while editing it.",
      ] },
      { heading: "When you already know the words", text: [
        "[MidiMusic](https://www.midimusic.ai/lyric-video-generator) describes a tap-along workflow for imported tracks and automatic timing for eligible songs made on its platform. A tap pass suits a clean vocal with distinct pauses between lines.",
        "With [VideoGenEditor](/lyric-video-generator), compare generated backgrounds across up to four models and set the lyric cues manually. Pick this workflow when you want a specific visual for each section and have time to place the words. Budget separately for each generation.",
      ] },
      { heading: "Run the same chorus through your shortlist", text: [
        "Use a recording you control. Choose a stretch with a proper name, a long vowel and two voices overlapping. Write down the intended words and the point where each phrase begins.",
        "Count spelling corrections, timing changes and lines that collide with the subject. Export one sample in your intended shape. Compare the time spent fixing that sample, the cost of the export and whether the finished file has any provider marks.",
      ] },
    ],
    faqs: [
      { q: "What if the lead and backing singers use different words?", a: "Decide which part a viewer should follow. Keep the lead on screen and give a backing response its own cue only when there is space to read it." },
      { q: "Can I use a different tool for the captions?", a: "Yes. Generate the background without text and import it into your chosen caption editor. Keep the original recording separate." },
    ],
  },
  {
    slug: "youtube-lyric-video",
    title: "How to Make a Lyric Video for YouTube",
    description: "Frame a landscape lyric video, budget caption cues for a full track and check a 1920 × 1080 export on a phone and larger screen.",
    intro: "For a full-song YouTube video, start with a wide frame and a plan for the whole recording. A chorus that looks striking full-screen can be hard to read in a small player. Test the smallest view before you commit to a type size.",
    sections: [
      { heading: "Make a landscape master", text: [
        "Choose a 16:9 project in the [timeline editor](/edit). It exports at 1920 × 1080. Use a landscape source when possible. Enlarging a portrait shot to fill the frame can cut off the singer or the artwork.",
        "Pick a [lyric background](/lyric-video-generator) with a readable central band. Try a low horizon for centered words or an empty stage with lights at the edges. Put the longest chorus line over the brightest moment of the shot.",
      ] },
      { heading: "Count your caption cues before editing", text: [
        `For a song with two 12-line verses, three six-line choruses and a four-line bridge, plan for 46 cues. That leaves ${LIMITS.texts - 46} text clips for an opening title or a closing credit under the editor’s ${LIMITS.texts}-clip limit.`,
        "If your count runs high, group a pair of short lines that viewers can read together. If the song needs independent timing on every line, make separate sections. Check that cuts fall in pauses so a word never straddles two exports.",
      ] },
      { heading: "Watch the file away from the timeline", text: [
        "Check the first consonant, a fast verse and the end of the last sustained note. Make sure the recording continues through any instrumental tail. Then shrink the player and read the same three moments again.",
        "For a vertical teaser, start a separate [Reels edit](/blog/animated-lyrics-reels). Reposition the text for the narrow frame instead of cropping a finished landscape file with captions already baked in.",
      ] },
    ],
    faqs: [
      { q: "Will a 720p background export at 1080p?", a: "The landscape project renders a 1920 × 1080 frame. Fresh text renders at that size, but scaling lower-resolution footage does not recover missing detail." },
      { q: "Where should the artist name go?", a: "Try the instrumental intro or the final hold. Leave the busiest verse for the lyrics themselves." },
    ],
  },
  {
    slug: "lyric-video-background-prompts",
    title: "20 AI Background Prompts for Lyric Videos",
    description: "Try 20 ready-to-edit lyric video prompts for city lights, illustrated paper scenes, atmospheric landscapes and abstract movement.",
    intro: "Choose a background based on where you want the words. A crowded skyline can work under a short title. A fast verse needs a larger area of even light. Each prompt below opens in the studio so you can change the scene before generating.",
    sections: [
      { heading: "Make one change per test", text: [
        "Try a six-second draft and place your longest line over it. Pause at the first, middle and last frame. If a bright object passes behind the letters, move that object to the edge in your next prompt. Keep the rest of the prompt unchanged.",
        "For a vertical version, describe a tall composition and set the matching shape in the studio. Check the [finished caption examples](/lyric-video-generator#lyric-examples) for ways to separate foreground movement from text.",
      ] },
    ],
    faqs: [
      { q: "How do I keep several scenes consistent?", a: "Repeat the color palette, light direction and camera height. Make the subject or time of day the only change between verses." },
      { q: "Can a prompt guarantee a clean loop?", a: "No. Choose repetitive motion, compare the opening and closing frames, then trim at the closest match." },
    ],
  },
  {
    slug: "mp3-to-lyric-video",
    title: "How to Turn an MP3 into a Lyric Video",
    description: "Use a local MP3 or a short audio URL, assemble your shots and solve doubled audio, missing tails and captions that drift out of sync.",
    intro: "If your song is an MP3 on your phone or computer, you can keep it as a file and upload it directly to the timeline editor. You only need a direct audio link when you want a compatible model to use that audio during generation.",
    sections: [
      { heading: "Use a local recording as the master", text: [
        "Open a project in the [editor](/edit) and upload the recording. The editor accepts MP3, WAV and M4A. Add a still cover or a video clip to the visual track and add the song as audio. Make the visual sequence long enough to cover the final note.",
        "To build the first verse, place your cover art for the intro and a [generated background](/lyric-video-generator) for the vocal. Listen through the transition before adding text. Moving that cut later can change where the next shot lands.",
      ] },
      { heading: "Use an audio URL for a specific shot", text: [
        "When motion should follow the recording, prepare a short excerpt. In the studio, select LTX-2.3 Fast and paste a direct audio file URL into Add media. A sharing page that opens a player or requires a login may not serve the actual file.",
        "The model accepts audio up to 30 seconds and produces 1–20 seconds of video. Select the duration deliberately. If the desired phrase starts 24 seconds into a recording, prepare an excerpt that begins near that phrase first.",
      ] },
      { heading: "Fix the three most common playback problems", text: [
        "If you hear an echo, select each generated clip and bring its volume to zero. If the ending disappears, check whether the last visual finishes before the recording. If the captions gradually drift, make sure you are timing the final mix, not a rehearsal take with a different tempo.",
      ] },
    ],
    faqs: [
      { q: "Can I make a lyric video without an audio URL?", a: "Yes. Upload your recording in the editor and use an existing image or generate footage from a text prompt." },
      { q: "Can I replace the recording at the end?", a: "Yes, but check the intro, each chorus and the final cue again. A different amount of silence at the start shifts all the lyrics." },
    ],
  },
  {
    slug: "animated-lyrics-reels",
    title: "How to Create Animated Lyrics for Instagram Reels",
    description: "Build a vertical lyric clip using timed phrase changes, movement behind the words and a clean return to the opening frame.",
    intro: "Try a six-second vertical edit with two lyric lines. Let the scene move while the words stay still, then change the text on a vocal cue. This creates a clear sense of rhythm with the editor’s ordinary timed text clips.",
    sections: [
      { heading: "Frame the shot for a phone", text: [
        "Start a Portrait project at 9:16. In the [lyric video maker](/lyric-video-generator), try a dark elevator mirror with colored lights travelling up the edges. Leave the central strip quiet and hold the camera steady.",
        "Place the longest line in the middle. On a phone, check whether the final word runs into the controls down the right side. If it does, break the phrase into two cues before reducing the text size.",
      ] },
      { heading: "Build a three-part hook", text: [
        "For a sample edit, show the opening phrase from 0 to 2 seconds. Cut to the reply from 2 to 5 seconds. Hold the last image for a second, then return to the opening frame. Replace those timings with the singer’s real phrasing.",
        "For a stepped reveal, use consecutive text clips. Put a short phrase on the first and the complete line on the second. Keep their size, color and position consistent. The change happens at a cut. The editor does not automatically animate each syllable.",
      ] },
      { heading: "Check the loop twice", text: [
        "Play the last second straight into the first. A moving light that jumps from top to bottom can reveal the seam. Trim near a dark frame or choose a motion that returns to where it started. Test the caption change with the sound muted too.",
      ] },
    ],
    faqs: [
      { q: "Can I reuse the file for Shorts or TikTok?", a: "The same 1080 × 1920 frame works as a vertical starting point. Preview it in each app to check that its controls leave the words visible." },
      { q: "Is this automatic karaoke highlighting?", a: "No. These are manually timed text changes. Use a word-timing tool if you need each word highlighted as it is sung." },
    ],
  },
  {
    slug: "lyric-video-cost",
    title: "How Much Does an AI Lyric Video Cost?",
    description: "Price a three-minute song with new footage, repeated choruses or a looping background. Account for retakes and separate draft costs.",
    intro: "Count the seconds of footage you plan to generate. That number can be much smaller than the song length. A ten-second loop and three minutes of unique footage can accompany the same recording at very different costs.",
    sections: [
      { heading: "Compare three budgets for a three-minute song", text: [
        `For a single loop, generate ten seconds once at ${lyricCost(10)} in 720p. Reuse it 18 times. Make a small test edit first to check that the join is hard to see.`,
        `For a recurring chorus, assume a 20-second hook plays three times. Make it once and reuse it twice. The remaining 120 seconds plus that one hook cost ${lyricCost(140)} at 720p or ${lyricCost(140, "1080p")} at 1080p.`,
        `For entirely new footage, nine 20-second clips cost ${lyricCost(180)} at 720p or ${lyricCost(180, "1080p")} at 1080p. These examples use the published [LTX-2.3 Fast rates](/models/ltx-2-3-fast) and assume one take per shot.`,
      ] },
      { heading: "Include the drafts you throw away", text: [
        `Suppose you try three five-second 720p drafts for an opening shot, then make one 10-second final in 1080p. The tests use ${lyricCost(15)} and the final uses ${lyricCost(10, "1080p")}. Only ten seconds go into the edit, but you paid for 25 generated seconds.`,
        "For a multi-model comparison, write down each model’s estimate separately. If you only need to change a word, edit the text clip. The background can stay exactly as it is.",
      ] },
      { heading: "Decide how many credits to buy", text: [
        "Add one extra take for the hardest scene. Subtract your existing credit balance and compare the result with the [one-time and monthly options](/pricing). Check the [duration table](/lyric-video-generator#lyric-cost) for a shorter project.",
      ] },
    ],
    faqs: [
      { q: "Do I pay again when the chorus repeats?", a: "Reusing footage in your project does not generate another clip. Requesting another take in the studio does." },
      { q: "Is a credit purchase the price of a single video?", a: "No. A purchase funds your balance. Each generation uses credits according to the model and settings." },
    ],
  },
  {
    slug: "lyric-video-vs-music-video",
    title: "Lyric Video vs Music Video for a Song Release",
    description: "Choose a lyric video, a performance video or a hybrid by testing the same chorus with and without words on screen.",
    intro: "Choose a lyric video when you want listeners to remember a line. Choose a performance or story video when a gesture, a place or a character tells part of the story. You can test both ideas with the same chorus before planning a whole release.",
    sections: [
      { heading: "Start with the question you want fans to answer", text: [
        "If the question is “What did they sing?”, plan for clear captions. A restrained background lets a listener follow an unfamiliar phrase or sing a response. Use the [lyric video generator](/lyric-video-generator) to test how much motion the words can tolerate.",
        "If the question is “What happens next?”, use the [music video generator](/ai-music-video-generator) to plan a sequence of shots. Give the character an action that starts in one shot and finishes in another. The audience needs to see the action without a line covering it.",
      ] },
      { heading: "Make two versions from the same recording", text: [
        "For a train-station chorus, try a nearly still platform with the lyric centered above the tracks. In a second version, follow a passenger as they step off the train and spot a familiar face. Keep the excerpt and total length identical.",
        "Show each cut once. Ask a listener which words they remember and what happened in the scene. If they remember the line but miss the reunion, let the text disappear just before the passenger reacts.",
      ] },
      { heading: "Plan a hybrid without doubling the work", text: [
        "Use the performance shot for the intro and bridge, then return to the lyric treatment for each chorus. Save a copy of the footage without captions. You can make a shorter [vertical edit](/blog/animated-lyrics-reels) without cropping words out of the landscape version.",
      ] },
    ],
    faqs: [
      { q: "Which format needs less footage?", a: "A lyric video can carry several lines on a single background. A performance video can also use one continuous take, so compare your actual shot lists before choosing." },
      { q: "Can the same artwork appear in both?", a: "Yes, if you have the rights to it. Carry over one recognizable detail, such as the station clock or the color of the train." },
    ],
  },
];

export const lyricGuides = guides.map(g => ({
  ...g, h1: g.title, path: `/blog/${g.slug}`,
  published: "2026-12-31", updated: "2026-12-31",
}));
