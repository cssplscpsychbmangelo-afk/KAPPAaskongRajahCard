import { useEffect, useState } from 'react';
import { ExternalLink, Music2, X } from 'lucide-react';
import { parseSpotifyTrack } from '../../shared/card-utils.js';

function safeThumbnailUrl(value) {
  if (typeof value !== 'string') return '';
  try {
    const thumbnail = new URL(value);
    return thumbnail.protocol === 'https:' ? thumbnail.href : '';
  } catch {
    return '';
  }
}

export default function SpotifyPreview({ url = '', showError = false, compact = false, onClear }) {
  const track = parseSpotifyTrack(url);
  const trackUrl = track?.url;
  const [metadata, setMetadata] = useState(null);
  const [metadataFailed, setMetadataFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setMetadata(null);
    setMetadataFailed(false);

    if (!trackUrl) return () => {
      active = false;
      controller.abort();
    };

    fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Spotify metadata unavailable');
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        setMetadata({
          title: typeof data.title === 'string' ? data.title : '',
          thumbnailUrl: safeThumbnailUrl(data.thumbnail_url),
        });
      })
      .catch((error) => {
        if (active && error.name !== 'AbortError') setMetadataFailed(true);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [trackUrl]);

  if (typeof url !== 'string' || !url.trim()) return null;
  if (!track) {
    if (!showError) return null;
    return (
      <div className="spotify-preview-error" role="alert">
        <Music2 size={16} /> That doesn’t look like a Spotify track link. Try a link like <strong>open.spotify.com/track/…</strong>.
      </div>
    );
  }

  const title = metadata?.title || 'Spotify song preview';

  return (
    <div className={`spotify-preview ${compact ? 'spotify-preview-compact' : ''}`}>
      <div className="spotify-preview-heading">
        <span className="spotify-heading-icon"><Music2 size={17} /></span>
        {metadata?.thumbnailUrl && <img src={metadata.thumbnailUrl} alt="" width="42" height="42" loading="lazy" />}
        <div className="spotify-preview-title">
          <span>CHRISTMAS SOUNDTRACK</span>
          <strong>{title || 'Spotify song preview'}</strong>
        </div>
        {onClear && <button type="button" onClick={onClear} aria-label="Remove Spotify song" title="Remove song"><X size={15} /></button>}
      </div>
      <iframe
        src={track.embedUrl}
        title={title}
        width="100%"
        height={compact ? 152 : 352}
        frameBorder="0"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="spotify-preview-footer">
        <span>{metadataFailed ? 'Player preview · open Spotify for song details' : 'Press play to listen with your card'}</span>
        <a href={track.url} target="_blank" rel="noreferrer noopener">Open in Spotify <ExternalLink size={13} /></a>
      </div>
    </div>
  );
}
