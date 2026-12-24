const urls = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]));

export const THUMBS = urls(import.meta.glob<string>('../art/thumb/*.webp', { eager: true, query: '?url', import: 'default' }));
export const PANES = urls(import.meta.glob<string>('../art/full/*.webp', { eager: true, query: '?url', import: 'default' }));
