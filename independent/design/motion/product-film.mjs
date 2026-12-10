// The silent edits share a timeline so rotation can keep the current shot.
export function mountProductFilm(video) {
  const portrait = matchMedia(video.querySelector('source[media]').media);
  const widePoster = video.poster;
  let inView = false;
  let pendingSeek = null;
  const setPoster = () => {
    video.poster = portrait.matches ? video.dataset.portraitPoster : widePoster;
  };
  function restoreTime() {
    if (pendingSeek !== null) video.currentTime = pendingSeek;
    pendingSeek = null;
  }
  function changeCut() {
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) pendingSeek = video.currentTime;
    setPoster();
    video.load();
    syncPlayback();
  }
  function syncPlayback() {
    video.autoplay = inView && !document.hidden;
    if (video.autoplay) {
      // A source swap or a fast scroll can interrupt a pending play request.
      video.play().catch(() => {});
    } else video.pause();
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  });
  setPoster();
  // Native autoplay handles the page before this controller takes over.
  syncPlayback();
  observer.observe(video);
  video.addEventListener('loadedmetadata', restoreTime);
  portrait.addEventListener('change', changeCut);
  document.addEventListener('visibilitychange', syncPlayback);
  return () => {
    observer.disconnect();
    video.removeEventListener('loadedmetadata', restoreTime);
    portrait.removeEventListener('change', changeCut);
    document.removeEventListener('visibilitychange', syncPlayback);
    video.poster = widePoster;
    video.pause();
  };
}
