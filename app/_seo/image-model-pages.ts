import type { ModelPage } from "./model-pages";
import { getModel } from "@/lib/runware/models";

function imagePage(copy: Omit<ModelPage, "name" | "maker" | "audio" | "tools" | "updated">): ModelPage {
  const model = getModel(copy.id);
  if (model?.type !== "image") throw new Error(`Missing image model: ${copy.id}`);
  return {
    ...copy,
    name: model.name,
    maker: model.organisation,
    h1: `${model.name} – ${copy.h1}`,
    updated: "2026-12-28",
    audio: false,
    tools: ["/image-to-video"],
  };
}

export const imageModelPages = [
  imagePage({
    id: "runware:400@2",
    slug: "flux-2-klein-9b",
    title: "FLUX.2 [klein] 9B – Image Drafts and Editing",
    description: "Try FLUX.2 [klein] 9B with a four-step prompt, up to four reference images and a fixed seed. See how size and step count affect the price.",
    h1: "Sketch a scene in four steps",
    summary: "Test camera angles and lighting with a fixed seed.",
    intro: "A storyboard often starts with a question about framing. With FLUX.2 [klein] 9B, you can run a four-step draft, keep the seed and move the camera in the next prompt. Compare the silhouettes before spending time on surface detail.",
    strengths: [
      "Use a negative prompt to exclude distractions like passing cars.",
      "Combine a location photo with a separate reference for a subject.",
    ],
    bestFor: [
      { title: "Storyboard panels", body: "Compare a street-level view with a view from a balcony." },
      { title: "Lighting tests", body: "Keep the framing and vary the time of day." },
    ],
    limits: ["Choose both dimensions in multiples of 16. Larger images, more steps and additional references can raise the estimate."],
    prompt: {
      text: "Low street view of a bicycle courier crossing a wet tram track at dawn. One yellow jacket against blue shop shutters. Leave the left third of the frame empty.",
      note: "Start at 1024 × 1024 with four steps. Change only the camera height for the next draft.",
    },
    faqs: [
      { q: "Will the same seed lock the composition?", a: "A seed helps you compare similar runs. Changing the prompt, size or references can still move objects in the frame." },
    {
      q: "How do I choose a storyboard angle before animating a scene?",
      a: "Shrink the drafts until each one is about the size of a phone thumbnail. Check where the courier enters, where the bike is heading and whether the path is clear. Use the frame that shows all three as the starting image for an [animation test](/image-to-video).",
    },
    ],
    alternatives: [
      { slug: "flux-3-image", why: "Place objects within specific regions and use up to ten references." },
    ],
  }),
  imagePage({
    id: "bfl:flux@3-image",
    slug: "flux-3-image",
    title: "FLUX 3 Image – AI Layouts and Reference Editing",
    description: "Place objects with FLUX 3 Image from Black Forest Labs. Try a product layout, compare prices through 4K and learn when to use a resolution preset.",
    h1: "Plan a layout with bounding boxes",
    summary: "Arrange products and reserve space for copy.",
    intro: "Start with the space your design needs to leave empty. FLUX 3 Image uses bounding boxes to place elements, so you can keep a product on one side of a banner and reserve the other for a headline.",
    strengths: [
      "Set a target region for a new object in a text-only scene.",
      "With a reference, identify the object to borrow and where to place it.",
    ],
    bestFor: [
      { title: "Store banners", body: "Keep the product outside the headline area." },
      { title: "Product collections", body: "Give each item a distinct region so their outlines stay legible." },
    ],
    limits: ["Resolution presets require a reference. For a text-only draft, choose a supported width and height together."],
    prompt: {
      text: "Wide studio photograph. A cobalt teapot occupies the right third, handle turned inward. Pale peach backdrop with a single soft shadow. Keep the left half completely clear.",
      note: "Place the target box on the right. Check whether the spout still fits after a mobile crop.",
    },
    faqs: [
      { q: "Can I use FLUX 3 Image without a reference?", a: "Yes. Start with a prompt and an exact supported size. A bounding box can mark where the new subject belongs." },
    {
      q: "How do I keep space for ad copy when changing aspect ratios?",
      a: "Plan the narrowest crop first. Place the product and its shadow inside that area, then reserve the remaining space for the headline. For a teapot, include the handle and the tip of the spout in the product area. Test the real headline over each crop before exporting.",
    },
    ],
    alternatives: [
      { slug: "flux-3-1-image", why: "Add masked edits or compare fast mode with standard pricing." },
    ],
  }),
  imagePage({
    id: "bfl:flux@3.1-image",
    slug: "flux-3-1-image",
    title: "FLUX 3.1 Image – Masked Edits and Fast Mode",
    description: "Compare FLUX 3.1 Image fast and standard rates from 1K to 4K. Learn how to use masks and reference images to change part of a product photo.",
    h1: "Edit one area of a photograph",
    summary: "Make local edits and compare fast and standard rates.",
    intro: "A new fabric can change the look of an entire room. With FLUX 3.1 Image, you can mark the upholstery for editing and use a second photo to describe the weave while keeping the room as your base.",
    strengths: [
      "Use a mask to define the area that should change.",
      "Try fast mode for several material options before choosing a larger output.",
    ],
    bestFor: [
      { title: "Interior previews", body: "Test upholstery against the existing floor and wall colors." },
      { title: "Packaging revisions", body: "Isolate a label while keeping the bottle and background in view." },
    ],
    limits: ["A masked edit needs at least one reference and accepts up to nine. Without a mask, the limit is ten."],
    prompt: {
      text: "Replace the seat fabric with the olive linen in the second photo. Follow the rounded seam and keep the folds at the back. Preserve the oak frame, floor and window reflections.",
      note: "Mask only the fabric. Inspect the seam where the cloth meets the wooden frame.",
    },
    faqs: [
      { q: "How do I compare fast and standard mode?", a: "Use the same references, mask, instructions and size for both runs. Compare the edges at full size and check the two rates in the pricing table." },
    {
      q: "How can I change a material without losing the shape underneath?",
      a: "Separate the texture you want from the structure you need to keep. For upholstery, describe the weave and colour of the new cloth, then name the folds and piping that should follow the original cushion. Check the corners where the material curves away from the light.",
    },
    ],
    alternatives: [
      { slug: "flux-3-image", why: "Plan a composition with source and target boxes." },
    ],
  }),
  imagePage({
    id: "google:gemini-nano-banana@3",
    slug: "gemini-nano-banana-3",
    title: "Gemini Nano Banana 3 – Image Editing and 8K Upscaling",
    description: "Explore Google Gemini Nano Banana 3 for masked edits, video references and upscaling to 8K. See supported formats and estimated image prices.",
    h1: "Turn a reference into a finished still",
    summary: "Edit a still, use a video reference or upscale one image to 8K.",
    intro: "A clip can supply the setting for a still photograph. Give Gemini Nano Banana 3 a video reference and describe the moment you want. Once the composition is settled, use a separate upscale request for a larger copy.",
    strengths: [
      "Use a reference video to show the subject from several angles.",
      "Use a mask with a reference image to narrow a correction.",
    ],
    bestFor: [
      { title: "Cover images", body: "Recompose a cooking clip into a single view of the finished dish." },
      { title: "Larger prints", body: "Upscale a selected still and inspect fine edges before printing." },
    ],
    limits: ["Upscaling requires exactly one image, no prompt and a 2K, 4K or 8K preset. Choose JPG, PNG or WEBP."],
    prompt: {
      text: "Use the kitchen in the reference clip. Show the instant a spoon lifts from the berry tart, a single drop of syrup suspended over the plate. Keep the blue tiles visible behind it.",
      note: "Use this prompt for generation. Remove the prompt and attach only the chosen still when upscaling.",
    },
    faqs: [
      { q: "Can I upscale a video with Nano Banana 3?", a: "The upscale task accepts one still image. A video can guide a separate generation, which produces an image you can then enlarge." },
    {
      q: "How do I pick a moment from a video for a still image?",
      a: "Identify an action with a clear visual peak. For a recipe thumbnail, describe the moment the spoon clears the tart while the filling still stretches. Include the camera angle and the part of the dish you want in focus. If you need an exact frame, extract it from the source video.",
    },
    ],
    alternatives: [
      { slug: "nano-banana-2-1", why: "Compose a still from video references at up to 4K." },
    ],
  }),
  imagePage({
    id: "google:nano-banana@2.1",
    slug: "nano-banana-2-1",
    title: "Nano Banana 2.1 – Google AI Image Generator and Editor",
    description: "Use Google Nano Banana 2.1 to plan a photo series with image and video references. Compare 1K, 2K and 4K estimates and try a reusable prompt.",
    h1: "Build a consistent series from references",
    summary: "Carry one subject and color palette through a photo series.",
    intro: "When a series needs the same subject in different scenes, put the recurring details in a system prompt. Use the main Nano Banana 2.1 prompt for the action and camera angle that change in each image.",
    strengths: [
      "Choose among three thinking levels for a generation.",
      "Reuse a reference clip for views of an object that a single photo misses.",
    ],
    bestFor: [
      { title: "Catalog series", body: "Keep the same materials and light across several angles." },
      { title: "Illustrated stories", body: "Repeat a character description while changing the scene." },
    ],
    limits: ["Use a supported pair of dimensions for text alone. A resolution preset needs a reference image."],
    prompt: {
      text: "A small brass desk fan stands on a mint filing cabinet. Frame the fan from directly above so the curved guard fills the square. Soft afternoon light from the left.",
      note: "Keep the brass finish and mint palette in the system prompt. Change the viewpoint to a low side view for the second image.",
    },
    faqs: [
      { q: "How do I keep the fan recognizable across shots?", a: "Attach the same clear product photo each time. Repeat its distinctive features and check the grille, stand and controls between shots." },
    {
      q: "How do I plan a consistent set of product photos?",
      a: "Choose a front view, an overhead view and one close-up of a distinctive part. Use the same source image and light direction for all three. Arrange the results side by side and compare the colour of the metal, the position of the switch and the shape of the base.",
    },
    ],
    alternatives: [
      { slug: "gemini-nano-banana-3", why: "Add an edit mask or upscale the chosen image to 8K." },
    ],
  }),
  imagePage({
    id: "google:nano-banana@2-lite",
    slug: "nano-banana-2-lite",
    title: "Nano Banana 2 Lite – 1K Image Generator and Editor",
    description: "Draft thumbnails with Google Nano Banana 2 Lite. Try a simple silhouette test, learn the 1K preset rules and compare estimated image costs.",
    h1: "Test a thumbnail at 1K",
    summary: "Test whether a thumbnail reads at a glance.",
    intro: "A thumbnail has to work at the size of a phone preview. Nano Banana 2 Lite gives you a single 1K tier for trying different crops and silhouettes. Shrink each result before choosing which idea to develop.",
    strengths: [
      "Use a reference photo to keep the main object familiar.",
      "Compare minimal and high thinking on the same prompt.",
    ],
    bestFor: [
      { title: "Thumbnail drafts", body: "Check how much of the frame the subject needs." },
      { title: "Color studies", body: "Test a bright object against different background colors." },
    ],
    limits: ["The only resolution preset is 1K. Without a reference image, select an exact supported size."],
    prompt: {
      text: "One red canoe seen straight down against deep green water. A pale paddle crosses the canoe diagonally. Tight crop, crisp outline, no shoreline or text.",
      note: "Preview at 160 pixels wide. If the paddle disappears, request a broader blade and stronger contrast.",
    },
    faqs: [
      { q: "Can Nano Banana 2 Lite generate a 4K version?", a: "Lite has a 1K tier. For a larger version, take the draft into Nano Banana 2.1 as a reference and choose 4K." },
    {
      q: "How do I test two thumbnail designs with the same subject?",
      a: "Keep the canoe and water colours identical. In one version place the canoe in the middle. In the other, move it to one side and leave room for a short title. View both beside the surrounding thumbnails and check whether the subject is still easy to identify.",
    },
    ],
    alternatives: [
      { slug: "nano-banana-2-1", why: "Choose from three size tiers up to 4K." },
    ],
  }),
  imagePage({
    id: "google:4@3",
    slug: "nano-banana-2",
    title: "Nano Banana 2 – AI Image Generation from 0.5K to 4K",
    description: "Try Google Nano Banana 2 for photo variations. Compare four resolution tiers, reference image charges and a sample landscape editing prompt.",
    h1: "Compare crops before a larger render",
    summary: "Explore a landscape at several crops and resolutions.",
    intro: "Start with a small version of a travel photograph to decide where the horizon belongs. Nano Banana 2 offers four resolution tiers, so you can move from a rough crop to a larger version with the original photo as a guide.",
    strengths: [
      "Use a video reference to show the landscape around the subject.",
      "Keep a seed for comparisons while refining one instruction at a time.",
    ],
    bestFor: [
      { title: "Travel covers", body: "Leave open sky for a title above the horizon." },
      { title: "Vertical crops", body: "Move a landmark toward the center for a narrow layout." },
    ],
    limits: ["A resolution preset requires an image reference. Reference photos and grounded search can add to the output price."],
    prompt: {
      text: "Reframe the lighthouse photo as a tall travel cover. Keep the striped tower centered in the lower half. Extend the pale sky above it and keep the rocky path visible at the bottom.",
      note: "Try a 0.5K draft with the source image attached. Check the horizon and the path before increasing resolution.",
    },
    faqs: [
      { q: "What changes the price of a Nano Banana 2 edit?", a: "The size tier sets the output rate. The number of reference images and use of grounded search can increase the total." },
    {
      q: "How do I turn a landscape photo into a vertical cover without cutting off the subject?",
      a: "Choose a landmark that must survive the crop. For a lighthouse, keep the lantern room and the path to the base in view. Ask for more sky above the tower if you need room for a title. Compare the coastline against the original before using the result.",
    },
    ],
    alternatives: [
      { slug: "nano-banana-2-lite", why: "Use a single 1K tier for thumbnail experiments." },
    ],
  }),
  imagePage({
    id: "meta:muse@image",
    slug: "muse-image",
    title: "Meta Muse Image – AI Photo Editing with References",
    description: "Create a still life with Meta Muse Image. Learn to combine up to ten photos, choose the 2K reference preset and check pricing per image.",
    h1: "Combine references into a single scene",
    summary: "Combine separate object and location photos in a still life.",
    intro: "A cup photographed outdoors and a table photographed indoors rarely share the same light. Use Muse Image to bring them into one scene, then describe where the light falls and how the objects touch.",
    strengths: [
      "Give each photo a specific role in the composition.",
      "Choose low or high thinking and compare how the scene fits together.",
    ],
    bestFor: [
      { title: "Tabletop scenes", body: "Match the shadows beneath objects from separate photographs." },
      { title: "Mood boards", body: "Borrow the palette from one reference and the setting from another." },
    ],
    limits: ["The 2K preset requires a reference. For a prompt alone, select a supported width and height."],
    prompt: {
      text: "Set the speckled cup from the first photo on the walnut desk from the second. The handle faces right. Late sunlight from the left casts one long shadow across the grain.",
      note: "Look at the base of the cup. Ask for a tight contact shadow if the cup appears to float.",
    },
    faqs: [
      { q: "How does Muse Image differ from Muse Image 2 on size?", a: "Muse Image offers a 2K reference preset and a list of exact sizes. Muse Image 2 takes custom dimensions within its aspect ratio and pixel limits." },
    {
      q: "How can I make objects from two photos look like they belong together?",
      a: "Compare the camera height in each reference. If you can see the top of the desk, you should also see inside the cup. Pick photos with similar viewpoints and describe one window lighting both objects. Check the direction of the handle's shadow against the other shadows on the desk.",
    },
    ],
    alternatives: [
      { slug: "muse-image-2", why: "Choose custom dimensions for a poster or opening frame." },
    ],
  }),
  imagePage({
    id: "openai:gpt-image@2.5-flare",
    slug: "gpt-image-2-5-flare",
    title: "GPT-Image-2.5 Flare – Transparent Product Images",
    description: "Create transparent product images with OpenAI GPT-Image-2.5 Flare. Try a cutout prompt, choose PNG or WEBP and compare quality settings.",
    h1: "Make a clean product cutout",
    summary: "Prepare transparent cutouts for product cards.",
    intro: "Fine details like laces and straps make a cutout difficult to reuse. Give GPT-Image-2.5 Flare a clear source photo and name the gaps that should stay transparent. Test the result on both a light and a dark background.",
    strengths: [
      "Choose transparent output for a product that will sit on different backgrounds.",
      "Use a mask with a source photo to revisit a rough edge.",
    ],
    bestFor: [
      { title: "Store listings", body: "Keep a consistent margin around each product." },
      { title: "Sticker sheets", body: "Give each silhouette a clean outer contour." },
    ],
    limits: ["Transparency requires PNG or WEBP. Enter both dimensions in multiples of 16."],
    prompt: {
      text: "Isolate the canvas shoe from the reference on a transparent background. Preserve the thin laces, metal eyelets and open space behind the heel loop. Center it with a narrow clear margin.",
      note: "Select transparent background and PNG. Place the result over black to spot pale fringes.",
    },
    faqs: [
      { q: "Why does my cutout have a solid background?", a: "Check the background option and file type. JPG cannot store transparency. Open the PNG or WEBP in an editor that shows a checkerboard." },
    {
      q: "How can I check the edges of a transparent product cutout?",
      a: "Place the PNG over a light surface and then a dark one. Inspect gaps between the laces, the inside of the handle or other fine openings. A coloured fringe is easier to spot on the opposite background. Check again at the size the product will appear in the final design.",
    },
    ],
    alternatives: [
      { slug: "gpt-image-2-6-flare", why: "Use a drawn markup layer to point out a problem edge." },
    ],
  }),
  imagePage({
    id: "openai:gpt-image@2.5-sunburst",
    slug: "gpt-image-2-5-sunburst",
    title: "GPT-Image-2.5 Sunburst – Detailed AI Photo Editing",
    description: "Edit product packaging with OpenAI GPT-Image-2.5 Sunburst. Learn how to prepare a mask, preserve reflections and check the output at full size.",
    h1: "Refine a packaging mockup",
    summary: "Refine a label while protecting surrounding details.",
    intro: "A label wraps around a bottle, so even a flat design has to follow a curve. Give GPT-Image-2.5 Sunburst the bottle photo and artwork separately. Describe which reflections cross the label and which belong to the glass.",
    strengths: [
      "Use a mask to mark the area for the new design.",
      "Bring separate references for the artwork and the material finish.",
    ],
    bestFor: [
      { title: "Label mockups", body: "Check how a graphic wraps around a curved surface." },
      { title: "Material studies", body: "Compare matte paper with a glossy sleeve under the same light." },
    ],
    limits: ["Masks require a reference photo. Check small lettering against the original artwork before production."],
    prompt: {
      text: "Replace the paper band on the amber jar with the fern pattern from the second image. Wrap it around the cylinder. Preserve the vertical reflection on the right and the clear glass below the band.",
      note: "Inspect the curved edges at full size. Add final legal text in your layout editor.",
    },
    faqs: [
      { q: "What should I include in the mask?", a: "Cover the band you want to replace. Leave the cap, rim and surrounding glass outside the edit area so you can compare them with the original." },
    {
      q: "How do I make a replacement label follow a curved jar?",
      a: "Show the complete jar in the source and use a straight view of the pattern as the design reference. Ask for the pattern to narrow towards the sides while the glass reflection stays in place. Compare the top and bottom edges with the curve of the original band.",
    },
    ],
    alternatives: [
      { slug: "gpt-image-2-5-flare", why: "Prepare a transparent cutout for the finished product." },
    ],
  }),
  imagePage({
    id: "openai:gpt-image@2.6-flare",
    slug: "gpt-image-2-6-flare",
    title: "GPT-Image-2.6 Flare – AI Image Editing with Markup",
    description: "Use OpenAI GPT-Image-2.6 Flare to guide photo edits with a marked overlay. Learn how to size the overlay and when to use a mask instead.",
    h1: "Point to an edit with a markup layer",
    summary: "Point out a specific object in a busy photo.",
    intro: "A shelf full of similar books makes a request like ‘change the blue one’ ambiguous. With GPT-Image-2.6 Flare, you can draw a circle over the intended spine on a separate layer and describe the replacement.",
    strengths: [
      "Use a transparent overlay aligned with the first photo.",
      "Choose a thinking level for the edit and compare how it handles fine boundaries.",
    ],
    bestFor: [
      { title: "Design reviews", body: "Turn a drawn correction into a revised draft." },
      { title: "Object changes", body: "Identify one item among similar neighbors." },
    ],
    limits: ["Choose either markup or a mask. The markup needs transparent pixels and must match the first reference in width and height."],
    prompt: {
      text: "Change the circled book spine to mustard cloth. Keep its height, worn corners and thin gold line. Leave the neighboring books unchanged and omit the circle from the final photograph.",
      note: "Draw on a transparent layer over the source. Export only that layer without trimming the canvas.",
    },
    faqs: [
      { q: "Why is the markup misaligned?", a: "Check that the first attachment is the photo you drew over. Export the overlay at the original pixel dimensions with no crop or rescaling." },
    {
      q: "How do I select one item in a crowded image for editing?",
      a: "Mark the item and describe its location relative to its neighbours. For a bookshelf, identify the book between the red atlas and the blue notebook. Say which part changes, such as the cloth colour, and check the books on either side after the edit.",
    },
    ],
    alternatives: [
      { slug: "gpt-image-2-5-sunburst", why: "Use a mask for a detailed packaging edit." },
    ],
  }),
  imagePage({
    id: "openai:gpt-image@2.6-sunburst",
    slug: "gpt-image-2-6-sunburst",
    title: "GPT-Image-2.6 Sunburst – AI Illustration and SVG",
    description: "Design a coordinated icon set with OpenAI GPT-Image-2.6 Sunburst. Try an SVG prompt, refine a shape with markup and check small-size legibility.",
    h1: "Plan a family of illustrated icons",
    summary: "Build related illustrations with a consistent stroke and palette.",
    intro: "The hard part of an icon family is making the last symbol look like the first. Start with one anchor illustration in GPT-Image-2.6 Sunburst. Reuse its proportions, corner radius and palette when you describe the next symbol.",
    strengths: [
      "Request SVG output for artwork you plan to scale.",
      "Use a marked reference to indicate a specific curve to revise.",
    ],
    bestFor: [
      { title: "Navigation icons", body: "Test symbols at their actual display size." },
      { title: "Instruction cards", body: "Repeat a familiar outline across related steps." },
    ],
    limits: ["Markup and masks are mutually exclusive. For an edit, attach the source illustration first."],
    prompt: {
      text: "Draw a square SVG icon of a watering can in side view. Use a single dark green outline with rounded ends, a wide loop handle and three separate blue drops. No gradients or lettering.",
      note: "Check the icon at 24 pixels. If the drops merge, ask for more space between them before drawing the next symbol.",
    },
    faqs: [
      { q: "Can I reuse the icon as a reference for GIF output?", a: "GIF generation takes a text prompt without reference images. Describe the icon in words and keep each side at or below 960 pixels." },
    {
      q: "How can I keep an SVG icon set visually consistent?",
      a: "Use one finished icon as the style reference. Specify the same canvas shape, line weight, corner treatment and padding for the next icon. Place the icons in a row at their intended size. Check that a narrow shape looks as prominent as a wide one before adjusting the spacing.",
    },
    ],
    alternatives: [
      { slug: "gpt-image-2-6-flare", why: "Try a markup-guided correction on a single illustration." },
    ],
  }),
  imagePage({
    id: "xai:grok-imagine@image-2.0",
    slug: "grok-imagine-image-2-0",
    title: "Grok Imagine Image 2.0 – xAI Photo Variations",
    description: "Try xAI Grok Imagine Image 2.0 for scene variations with up to three references. Compare 1K and 2K prices and see how quality affects the estimate.",
    h1: "Change the weather in a photo",
    summary: "Restyle a scene with up to three source photos.",
    intro: "A weather change affects more than the sky. Ask Grok Imagine Image 2.0 to change the light, ground and distant contrast together. Keep the original street photo as a reference so the buildings remain easy to compare.",
    strengths: [
      "Use separate photos for the location, weather and color treatment.",
      "Compare the same crop at 1K and 2K.",
    ],
    bestFor: [
      { title: "Location scouting", body: "Preview an overcast version of a sunny street." },
      { title: "Seasonal campaigns", body: "Revisit a storefront with different weather and light." },
    ],
    limits: ["Use an exact supported size for text alone. A resolution preset needs a reference, and each reference adds to the estimate."],
    prompt: {
      text: "Turn this sunny market street into a scene just after rain. Darken the paving stones, soften the distant roofs and reflect the orange awning in a shallow puddle. Keep the storefront geometry.",
      note: "Check that the reflection sits beneath the correct awning. Add a second reference only if the wet pavement needs more guidance.",
    },
    faqs: [
      { q: "Does changing quality affect the price?", a: "Yes. The listed base rates use low quality. Medium quality adds a charge, and reference images are priced separately." },
    {
      q: "How do I change the weather in a street photo while keeping the buildings recognisable?",
      a: "Identify two fixed details, such as the roofline and the number of shop windows. Describe the weather through its effects on existing surfaces. For rain, ask for wet paving, softer shadows and reflections below the shop lights. Compare the window frames and street signs with the original.",
    },
    ],
    alternatives: [
      { slug: "muse-image", why: "Combine more than three photos in a single scene." },
    ],
  }),
];
