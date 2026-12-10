"""Encode the two edits of Air in Motion from the JavaScript timeline.

Run `python3 independent/film/look-closer/render.py OUTPUT_DIR` with FFmpeg
and Playwright Chromium installed. Set CHROME_PATH to use desktop Chrome.
Pass --proof for seven stills from each edit or --cut portrait to render one.
"""
import argparse
import base64
import concurrent.futures
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import subprocess
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIZES = {'wide': (1600, 900), 'portrait': (864, 1080)}


class SilentFiles(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/render-frame':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'<!doctype html><title>Air in Motion</title>')
            return
        super().do_GET()

    def log_message(self, *args):
        pass


def render_cut(cut, options, url, directory):
    width, height = SIZES[cut]
    with sync_playwright() as pw:
        settings = {'executable_path': options.chrome} if options.chrome else {}
        browser = pw.chromium.launch(**settings)
        page = browser.new_page()
        page.goto(url + '/render-frame', wait_until='domcontentloaded')
        frames, fps = page.evaluate('''async ([w,h]) => {
            const { createFilm } = await import('/film/look-closer/film.mjs');
            const canvas = document.createElement('canvas');
            canvas.width=w; canvas.height=h;
            const film=await createFilm(canvas);
            window.expose=(frame,mime,quality) => {
                film.render(frame);
                return canvas.toDataURL(mime,quality).split(',')[1];
            };
            return [film.frames, film.fps];
        }''', [width, height])

        def frame(i, mime='image/jpeg', quality=.962):
            return base64.b64decode(page.evaluate('args => window.expose(...args)', [i, mime, quality]))

        if options.proof:
            for n, fraction in enumerate([.066, .252, .429, .541, .625, .77, .917]):
                (directory / f'{cut}-{n}.jpg').write_bytes(frame(round(frames * fraction)))
            browser.close()
            return
        basename = 'look-closer' if cut == 'wide' else 'look-closer-portrait'
        # A well-established frame makes a legible cover before playback starts.
        (directory / f'{basename}-poster.webp').write_bytes(frame(53, 'image/webp', .92))
        rate = '2900k' if cut == 'wide' else '2150k'
        buffer = '5800k' if cut == 'wide' else '4300k'
        ffmpeg = [options.ffmpeg, '-hide_banner', '-loglevel', 'error', '-y',
                  '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-',
                  '-map', '0:v:0', '-an',
                  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
                  '-c:v', 'libx264', '-crf', '21', '-preset', 'medium', '-maxrate', rate, '-bufsize', buffer,
                  '-g', '48', '-threads', '4', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709',
                  '-map_metadata','-1','-metadata','title=Air in Motion — STRYDE',
                  '-movflags', '+faststart', str(directory / f'{basename}.mp4')]
        proc = subprocess.Popen(ffmpeg, stdin=subprocess.PIPE)
        try:
            for i in range(frames):
                proc.stdin.write(frame(i))
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError(f'{cut} encoding failed')
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()
            browser.close()
        print(f'{basename}: {frames} frames at {width}x{height}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--chrome', default=os.environ.get('CHROME_PATH'))
    parser.add_argument('--ffmpeg', default=os.environ.get('FFMPEG_PATH', 'ffmpeg'))
    parser.add_argument('--proof', action='store_true')
    parser.add_argument('--cut', choices=SIZES, action='append')
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SilentFiles, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with tempfile.TemporaryDirectory(dir=options.output) as temp:
            directory = Path(temp)
            cuts = list(dict.fromkeys(options.cut or SIZES))
            url = f'http://127.0.0.1:{server.server_port}'
            with concurrent.futures.ThreadPoolExecutor(max_workers=len(cuts)) as pool:
                jobs = [pool.submit(render_cut, cut, options, url, directory) for cut in cuts]
                for job in jobs:
                    job.result()
            for file in directory.iterdir():
                file.replace(options.output / file.name)
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


if __name__ == '__main__':
    main()
