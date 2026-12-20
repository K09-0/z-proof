import { useCallback, useRef, useState } from 'react';

const MIME_TYPES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

/** Records the current browser tab (screen-capture API) and downloads the result when stopped. */
export function useTabRecorder(fileName: string) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      setError('This browser cannot record a tab. Use desktop Chrome or Edge.');
      return false;
    }

    let stream: MediaStream;
    try {
      const options = { video: { frameRate: 30 }, audio: true, systemAudio: 'include', preferCurrentTab: true, selfBrowserSurface: 'include' };
      stream = await navigator.mediaDevices.getDisplayMedia(options as DisplayMediaStreamOptions);
    } catch (e) {
      setError(
        (e as DOMException).name === 'NotAllowedError'
          ? 'Recording was cancelled or is blocked here. Open the published site and try again.'
          : 'Could not start recording in this browser.',
      );
      return false;
    }

    const mimeType = MIME_TYPES.find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];

    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      recorder.current = null;
      setRecording(false);
      if (!chunks.length) {
        setError('Nothing was recorded.');
        return;
      }
      const type = rec.mimeType || 'video/webm';
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    };
    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (rec.state === 'recording') rec.stop();
    });

    rec.start(1000);
    recorder.current = rec;
    setRecording(true);
    return true;
  }, [fileName]);

  return { recording, error, start, stop };
}
