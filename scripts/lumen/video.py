"""Build the four interactive guides with the orbital frames from render.py -- motion
and the 20s instrumental WAV supplied as the first argument. No external resources."""
from pathlib import Path
from urllib.parse import urlsplit
from shutil import which
from playwright.sync_api import sync_playwright
import base64, subprocess, sys

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=ROOT/'assets'/'demos'
WORK=ROOT/'artifacts'/'motion487'
def serve(route):
    url=urlsplit(route.request.url)
    if url.hostname!='guide.invalid':return route.abort()
    if url.path=='/':return route.fulfill(body='<!doctype html><meta charset="utf-8">',content_type="text/html")
    path=(ROOT/url.path.lstrip('/')).resolve()
    if ROOT not in path.parents or not path.is_file():return route.abort()
    return route.fulfill(path=path)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(service_workers='block')
    page.route('**/*',serve)
    page.goto('https://guide.invalid/')
    page.add_script_tag(path=str(HERE/'guide.js'))
    for key in sys.argv[2:] or ['stream','cobra','cochera','alquiler']:
        assert key in ('stream','cobra','cochera','alquiler')
        page.evaluate('k=>prepare(k)',key)
        def frame(n):
            return base64.b64decode(page.evaluate('n=>videoFrame(n)',n))
        if sys.argv[1]=='preview':
            for n in (32,119,239,360,459):
                (WORK/f'{key}-{n}.jpg').write_bytes(frame(n))
            continue
        (OUT/(key+'.jpg')).write_bytes(frame(33))
        tmp=WORK/(key+'.mp4')
        proc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate','24','-i','-','-i',sys.argv[1],
            '-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-g','48','-crf','20','-preset','veryfast',
            '-c:a','aac','-b:a','128k','-ar','48000','-t','20','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
        try:
            for n in range(480):proc.stdin.write(frame(n))
        finally:
            proc.stdin.close()
            if proc.wait():raise RuntimeError(key)
        tmp.replace(OUT/(key+'.mp4'))
        print(key,(OUT/(key+'.mp4')).stat().st_size,flush=True)
    browser.close()
