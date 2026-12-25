"""Regression, real menu → explorer → downloaded PNG. Requires Pillow/Playwright.
Use CHROMIUM plus optional VIEWPORT=360x740 to run one case. Does not patch the renderer.
"""
import os
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = "http://127.0.0.1:8082/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
        args=["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--ignore-gpu-blocklist"])
    for w,h,touch in [(1180,720,False),(360,740,True),(740,360,True)]:
        if os.getenv("VIEWPORT") not in (None, f"{w}x{h}"): continue
        page = browser.new_page(viewport={"width":w,"height":h},has_touch=touch,
                                device_scale_factor=1,reduced_motion="reduce")
        page.set_default_timeout(120_000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.route(url+"**",lambda r:r.fulfill(path=root/(r.request.url[len(url):].split("?")[0] or "index.html")))
        page.add_init_script("""localStorage.setItem('pesadilla.visualQuality','stable');
          localStorage.setItem('pesadilla.menu',JSON.stringify({volume:0,reduce:true,light:false,hudHints:false}));""")
        page.goto(url)
        def act(s):
            (page.locator(s).tap if touch else page.locator(s).click)()
        act('[data-action=developer]');act('[data-action=explore]')
        page.wait_for_function('window.visualQuality.stats().measurement?.scene==="explore"')
        assert page.locator('#survey optgroup').count()==3
        pose=page.locator('#survey output').text_content()
        act('#survey [data-more]');act('#survey [data-grid]')
        assert page.locator('#survey-thirds').is_visible()
        with page.expect_download() as save:
            act('#survey [data-shot]')
        photo=Image.open(save.value.path()).convert('RGB')
        act('#survey [data-more]');act('#survey [data-clean]')
        assert not page.locator('#survey-thirds').is_visible() and not page.locator('#survey').is_visible()
        assert page.locator('#survey-restore').evaluate("e=>+getComputedStyle(e).opacity")==0
        clean=Image.open(BytesIO(page.screenshot())).convert('RGB')
        assert min(ImageStat.Stat(photo).stddev)>6,'A photo should not be blank'
        diff=ImageChops.difference(photo.resize(clean.size,Image.Resampling.BILINEAR),clean)
        # Compare actual pixels, not just `display:none`. Allow small driver/rain variation.
        assert sum(ImageStat.Stat(diff).mean)/3<3.0,'A clean photo unexpectedly differs from the view'
        if touch: page.touchscreen.tap(w//2,h//2)
        else: page.keyboard.press('h')
        assert page.locator('#survey').is_visible() and page.locator('#survey-thirds').is_visible()
        assert pose==page.locator('#survey output').text_content()
        assert not errors,errors
        print('OK',w,h,'clean PNG, composition grid, restored camera');page.close()
    browser.close()
