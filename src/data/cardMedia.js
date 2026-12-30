import media from 'virtual:card-media';

export function cardMediaSource(path) {
  return media[path] || path;
}
