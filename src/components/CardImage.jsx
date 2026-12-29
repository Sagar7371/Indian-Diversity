import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import './cardImage.css';

const CACHE_KEY = 'indian-diversity-commons-image-cache-v1';
const CACHE_TTL = 14 * 24 * 60 * 60 * 1000;
const requestCache = new Map();

function readStored(keyword) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    const entry = all[keyword];
    if (entry && Date.now() - entry.savedAt < CACHE_TTL) return { cached: true, data: entry.data };
  } catch { /* Storage may be unavailable; in-memory cache still works. */ }
  return null;
}

function storeResult(keyword, data) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    all[keyword] = { savedAt: Date.now(), data };
    localStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch { /* Ignore quota/privacy-mode errors. */ }
}

async function searchCommons(keyword) {
  const normalized = keyword.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;
  if (requestCache.has(normalized)) return requestCache.get(normalized);

  const stored = readStored(normalized);
  if (stored?.cached) {
    const cached = Promise.resolve(stored.data);
    requestCache.set(normalized, cached);
    return cached;
  }

  const request = (async () => {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '1',
      gsrsearch: normalized,
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '1000'
    });
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
    if (!response.ok) throw new Error(`Wikimedia Commons request failed (${response.status})`);
    const result = await response.json();
    const page = Object.values(result?.query?.pages || {})[0];
    const info = page?.imageinfo?.[0];
    if (!info?.thumburl && !info?.url) {
      storeResult(normalized, null);
      return null;
    }
    const title = String(page.title || '').replace(/^File:/, '');
    const data = {
      imageUrl: info.thumburl || info.url,
      fileUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(title.replace(/ /g, '_'))}`,
      fileTitle: title,
      author: info.extmetadata?.Artist?.value?.replace(/<[^>]*>/g, '').trim() || '',
      license: info.extmetadata?.LicenseShortName?.value || ''
    };
    storeResult(normalized, data);
    return data;
  })().catch((error) => {
    requestCache.delete(normalized);
    throw error;
  });
  requestCache.set(normalized, request);
  return request;
}

export default function CardImage({ keyword, title, stateName, alt, className = '', credit = true }) {
  const query = String(keyword || [title, stateName].filter(Boolean).join(' ')).trim();
  const [status, setStatus] = useState('loading');
  const [image, setImage] = useState(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const frameRef = useRef(null);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) { setShouldLoad(true); return undefined; }
    if (typeof IntersectionObserver === 'undefined') { setShouldLoad(true); return undefined; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: '240px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoad) return undefined;
    let current = true;
    setStatus('loading');
    setImage(null);
    searchCommons(query).then((result) => {
      if (!current) return;
      setImage(result);
      setStatus(result ? 'ready' : 'empty');
    }).catch(() => {
      if (current) setStatus('empty');
    });
    return () => { current = false; };
  }, [query, shouldLoad]);

  return (
    <div ref={frameRef} className={`cardImageFrame ${className}`} data-image-status={status}>
      {status === 'loading' && (
        <div className="cardImagePlaceholder isLoading" role="status" aria-label="Loading image">
          <span className="cardImageShimmer" />
          <span>Finding image…</span>
        </div>
      )}
      {status === 'empty' && (
        <div className="cardImagePlaceholder" role="img" aria-label={alt || title || 'Image unavailable'}>
          <ImageIcon size={25} strokeWidth={1.5} />
          <span>Image unavailable</span>
        </div>
      )}
      {status === 'ready' && image && (
        <>
          <img
            src={image.imageUrl}
            alt={alt || title || image.fileTitle}
            loading="lazy"
            decoding="async"
            onError={() => setStatus('empty')}
          />
          {credit && (
            <a className="cardImageCredit" href={image.fileUrl} target="_blank" rel="noreferrer" title={`Wikimedia Commons: ${image.fileTitle}`}>
              Wikimedia Commons
              {image.author && <span> · {image.author}</span>}
              {image.license && <span> · {image.license}</span>}
            </a>
          )}
        </>
      )}
    </div>
  );
}
