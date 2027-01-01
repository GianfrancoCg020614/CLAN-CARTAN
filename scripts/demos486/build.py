"""Run locally with Playwright, Chromium, Open Sans and ffmpeg. Generates only original drawings."""
import base64
from pathlib import Path
from shutil import which
import subprocess
import sys
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/'assets'/'demos'
OUT.mkdir(exist_ok=True,parents=True)
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    page=browser.new_page()
    page.route('**/*',lambda r:r.abort())
    page.add_script_tag(path=str(HERE/'art.js'))
    page.add_script_tag(path=str(HERE/'render.js'))
    for key in sys.argv[1:] or page.evaluate('Object.keys(demos)'):
        assert key in ('cobra','cochera','alquiler','stream')
        (OUT/(key+'.svg')).write_text(page.evaluate('k=>art(k)', key))
        path=OUT/(key+'.mp4')
        proc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate','24','-i','-',
            '-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-g','48','-crf','20',
            '-preset','fast','-movflags','+faststart',str(path)],stdin=subprocess.PIPE)
        try:
            for frame in range(288):
                jpg=page.evaluate('([key,n])=>renderFrame(key,n)',[key,frame])
                proc.stdin.write(base64.b64decode(jpg))
        finally:
            proc.stdin.close()
            if proc.wait():raise RuntimeError(key)
        print(key,path.stat().st_size,flush=True)
    browser.close()
