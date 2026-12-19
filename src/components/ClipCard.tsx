import type { Clip } from "../lib/types"

interface ClipCardProps {
  clip: Clip
}

export function ClipCard({ clip }: ClipCardProps) {
  return (
    <article className="clip-card">
      <h3>{clip.title}</h3>
      {clip.twitch_video_id ? (
        <iframe
          title={clip.title}
          src={`https://player.twitch.tv/?video=${encodeURIComponent(clip.twitch_video_id)}&parent=${window.location.hostname}`}
          allowFullScreen
          loading="lazy"
        />
      ) : (
        <p>Clip pendiente de añadir</p>
      )}
      <p>{clip.author}</p>
    </article>
  )
}
