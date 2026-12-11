/* eslint-disable @next/next/no-img-element */

/** Photo de profil, ou l'initiale sur fond violet animé. */
export default function Avatar({ name, photo, size = 48 }: { name: string; photo?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (photo) {
    return <img src={`/api/photos/${photo}`} alt={name} style={style} className="shrink-0 rounded-full object-cover ring-2 ring-white" />;
  }
  return (
    <span style={style} className="bg-violet-anime grid shrink-0 place-items-center rounded-full font-bold text-white ring-2 ring-white" aria-hidden>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
