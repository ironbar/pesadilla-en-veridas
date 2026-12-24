"""Visual-roadmap navigation and data quality; run with Playwright + Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = 'http://127.0.0.1:8082/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--enable-unsafe-swiftshader'])
    for w,h,touch in [(1280,720,False),(360,740,True),(740,360,True),(320,480,True)]:
        page = browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.route(url+'**',lambda route:route.fulfill(path=root/(route.request.url[len(url):].split('?')[0] or 'index.html')))
        page.goto(url)
        data = page.evaluate('VISUAL_ROADMAP')
        items = [item for group in data['groups'] for item in group['items']]
        assert len({i['id'] for i in items})==len(items)>=29
        completed=[i for i in items if i.get('status')=='done']
        assert len(completed)>=29 and all(i.get('implementation') for i in completed)
        assert [g['priority'] for g in data['groups']]==['P0','P1','P2']
        assert all(i['effort'] in ('S','M','L') and all(i.get(k) for k in ('title','area','location','problem','improvement','acceptance','evidence')) for i in items)
        page.locator('[data-action=developer]').click()
        page.locator('[data-action=roadmap]').click()
        host=page.locator('#visual-roadmap')
        assert host.locator('.roadmap-entry').count()==len(items)
        assert host.locator('.roadmap-done').count()==len(completed)
        assert f'{len(completed)} completadas' in host.locator('.roadmap-kicker').inner_text()
        assert host.evaluate('el=>el.scrollHeight>el.clientHeight&&el.scrollWidth<=el.clientWidth+1')
        assert host.locator('.roadmap-entry').first.is_visible()
        assert host.locator('.roadmap-entry').first.locator('h4').inner_text()==items[0]['title']
        assert host.locator('.roadmap-entry').nth(1).locator('h4').inner_text()==items[1]['title']
        host.evaluate('el=>el.scrollTop=el.scrollHeight')
        assert host.evaluate('el=>el.scrollTop>0')
        back=page.locator('#back')
        assert back.evaluate('el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}')
        back.click()
        assert page.locator('#developer').is_visible() and not host.is_visible()
        if not touch:
            page.locator('[data-action=roadmap]').click()
            view=host.locator('.roadmap-view').first
            bookmark=view.get_attribute('href')
            assert bookmark.startswith('#vista=')
            view.click()
            page.wait_for_function('office.active',timeout=60000)
            assert page.evaluate('location.hash')==bookmark
            assert not page.locator('dialog[aria-labelledby=heading]').is_visible()
            page.keyboard.press('m')
            page.wait_for_function('!office.active')
            page.wait_for_function("document.activeElement?.dataset.action==='roadmap'")
            assert page.locator('#developer').is_visible() and not page.evaluate('location.hash')
        assert not errors,errors
        print(f'OK {w}x{h}: {len(items)} cards')
        page.close()
    browser.close()
