import Image, { type StaticImageData } from "next/image";

export const previewSizes = "(min-width: 1440px) 608px, (min-width: 1024px) 43vw, (min-width: 688px) 624px, 94vw";

export function PreviewOptions<T extends { image: StaticImageData; label: string }>({
  label, options, selected, onSelect,
}: {
  label: string;
  options: T[];
  selected: T;
  onSelect: (option: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-3">
      {options.map(option => (
        <button
          key={option.label}
          type="button"
          aria-pressed={selected === option}
          onClick={() => onSelect(option)}
          className="flex min-h-12 flex-col items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white/80 p-1.5 text-xs font-medium transition-colors
            hover:border-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500
            aria-pressed:border-indigo-500 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700 aria-pressed:ring-1 aria-pressed:ring-indigo-500
            @max-[19rem]:text-[0.6875rem] @lg:flex-row @lg:justify-start @lg:gap-2 @lg:p-2 @lg:text-sm @xl:gap-3
            dark:border-white/15 dark:bg-zinc-900 dark:aria-pressed:border-indigo-400 dark:aria-pressed:bg-indigo-400/15 dark:aria-pressed:text-indigo-200"
        >
          <Image src={option.image} width={48} height={36} alt="" className="h-8 w-12 rounded-md object-cover sm:h-9" />
          {option.label}
        </button>
      ))}
    </div>
  );
}
