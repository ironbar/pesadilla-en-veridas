"""Run with Playwright and Chromium from the repository root."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = "http://127.0.0.1:8082/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 args=["--enable-unsafe-swiftshader"])
    for width,height,touch in [(1280,720,False),(360,740,True),(740,360,True)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=touch)
        errors = []
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.route(url+"**",lambda r:r.fulfill(path=root/(r.request.url[len(url):].split("?")[0] or "index.html")))
        page.goto(url)
        def choose(action):
            button=page.locator('[data-action="'+action+'"]')
            button.tap() if touch else button.click()
        def check(actions):
            assert page.locator('nav button:visible').evaluate_all(
                'bs=>bs.map(b=>b.dataset.action)')==actions.split()
            assert page.locator('nav button:visible').evaluate_all(
                'bs=>bs.every(b=>b.getBoundingClientRect().bottom<=innerHeight)')
        check('rescue survival fight developer')
        for action,image in [('survival','roster-survival.webp'),('fight','roster-club.webp')]:
            choose(action)
            assert page.locator('#roster button:not([data-enemy=all]):visible').count()==11
            assert page.locator('#roster button:not([data-enemy=all]):visible').evaluate_all(
                'bs=>bs.every(b=>b.getBoundingClientRect().height>=44&&b.scrollHeight<=b.clientHeight+1)')
            assert image in page.locator('#roster [data-enemy=gonzalo]').evaluate("el=>getComputedStyle(el,':before').backgroundImage")
            if width>850:
                assert page.locator('#identity-preview').is_visible()
                page.locator('#roster [data-enemy=maria]').focus()
                assert page.locator('#identity-preview strong').text_content()=='María'
                page.keyboard.press('ArrowDown')
                assert page.locator('#identity-preview strong').text_content()==page.evaluate('document.activeElement.textContent')
                assert page.locator('#identity-preview strong').text_content()!='María'
            assert page.locator('#roster').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            assert page.locator('#back').evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
            page.locator('#roster [data-enemy=paco]').scroll_into_view_if_needed()
            page.locator('#back').click()
            page.wait_for_selector('dialog',state='hidden')
        page.locator('#control-help').click()
        assert page.locator('#control-mode option').count()==5
        for mode in ['adventure','survival','rescue','fight','explore']:
            page.locator('#control-mode').select_option(mode)
            assert page.locator('#control-guide dt').count()>=8
            for device in ['desktop','touch']:
                page.locator('[data-method='+device+']').click()
                assert page.locator('[data-method='+device+']').get_attribute('aria-pressed')=='true'
                assert page.locator('#guide-'+device).is_visible()
                assert not page.locator('#guide-'+('touch' if device=='desktop' else 'desktop')).is_visible()
                assert page.locator('#guide-'+device+' kbd:visible').count()>=4
        assert page.locator('#control-guide').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        page.locator('#back').click();page.wait_for_selector('dialog',state='hidden')
        version=page.locator('#game-version')
        assert version.is_hidden()
        repo=page.get_by_role('link',name='GitHub')
        assert repo.is_hidden()
        choose('developer')
        assert repo.get_attribute('href')=='https://github.com/ironbar/pesadilla-en-veridas'
        assert repo.get_attribute('target')=='_blank'
        repo.click(trial=True)
        assert version.is_visible() and version.text_content().removeprefix('Versión ').isdigit()
        assert version.evaluate('''el=>{
            const r=el.getBoundingClientRect()
            return r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
                document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
        }''')
        check('adventure explore options credits roadmap back')
        for action,title in [('options','Opciones'),('credits','Créditos'),('roadmap','Roadmap gráfico')]:
            choose(action)
            assert page.locator('dialog[open] h2').text_content()==title
            if action=='credits':
                source=page.get_by_role('link',name='Modelos, autores y adaptaciones del exterior')
                assert source.get_attribute('href').endswith('/main/docs/exterior-fotografia.md')
                assert 'Vinish.Dev · CC BY 4.0' in source.locator('..').inner_text()
            if action=='roadmap':
                assert page.locator('#visual-roadmap').is_visible()
                assert page.locator('#visual-roadmap .roadmap-entry').count()==page.evaluate("VISUAL_ROADMAP.groups.reduce((n,g)=>n+g.items.length,0)")
                assert page.locator('.roadmap-verdict').count()==page.evaluate("Object.keys(VISUAL_ROADMAP.visualReview.items).length")
                assert not page.locator('.roadmap-done').count(), 'Old completion pills must not replace the visual review'
                assert page.locator('#visual-roadmap .roadmap-entry h4').first.text_content()==page.evaluate('VISUAL_ROADMAP.groups.find(g=>g.items.length).items[0].title')
                assert page.locator('#back').evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
                assert page.locator('#visual-roadmap').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            if touch:
                page.locator('#back').tap()
            else:
                page.keyboard.press('Escape')
            page.wait_for_selector('dialog',state='hidden')
            check('adventure explore options credits roadmap back')
        choose('back')
        assert version.is_hidden()
        check('rescue survival fight developer')
        if not touch:
            for key in ['Enter','ArrowUp','Escape','ArrowDown']:
                page.keyboard.press(key)
            assert page.locator('nav button:focus').get_attribute('data-action')=='rescue'
            choose('developer')
            choose('explore')
            page.wait_for_function('office.active')
            page.keyboard.press('m')
            check('adventure explore options credits roadmap back')
            assert page.locator('nav button:focus').get_attribute('data-action')=='explore'
        assert not errors,errors
        print("OK",width,height)
        page.close()
    browser.close()
