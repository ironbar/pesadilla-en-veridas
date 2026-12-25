"""Visual-roadmap navigation and data quality; run with Playwright + Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = 'http://127.0.0.1:8082/'
# Optional menu-only check: no 3D context; still enters normal menus and checks every bookmark.
menu_only = os.getenv('ROADMAP_MENU_ONLY') == '1'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu','--disable-webgl'] if menu_only else ['--enable-unsafe-swiftshader'])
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
        assessments=data['visualReview']['items']; version=data['visualReview']['version']
        assert version==69 and set(assessments)=={i['id'] for i in items}
        counts={k:sum(r['status']==k for r in assessments.values()) for k in ('clear','partial','unverified')}
        assert sum(counts.values())==len(items) and all(counts.values())
        assert all(r['observed'].strip() and r['remaining'].strip() for r in assessments.values())
        assert assessments['perfiles-de-calidad']['status']=='unverified'
        assert [g['priority'] for g in data['groups']]==['P0','P1','P2']
        assert all(i['effort'] in ('S','M','L') and all(i.get(k) for k in ('title','area','location','problem','improvement','acceptance','evidence')) for i in items)
        page.locator('[data-action=developer]').click()
        page.locator('[data-action=roadmap]').click()
        host=page.locator('#visual-roadmap')
        plan=host.locator('.roadmap-animations')
        assert not plan.evaluate('el=>el.open')
        plan.locator('summary').focus()
        page.keyboard.press('Enter')
        assert plan.evaluate('el=>el.open') and plan.locator('h3').count()==6
        assert '12,9 cm' in plan.inner_text() and 'Parpadeo' in plan.inner_text()
        assert plan.locator('.roadmap-animation-result').count()==6
        assert plan.locator('.roadmap-animation-result').filter(has_text='Mejora clara').count()==4
        assert plan.locator('.roadmap-animation-result').filter(has_text='Mejora parcial').count()==2
        plan.locator('summary').click()
        assert not plan.evaluate('el=>el.open')
        assert host.locator('.roadmap-entry').count()==len(items)
        assert host.locator('.roadmap-verdict').count()==len(items)
        assert 'completadas' not in host.locator('.roadmap-kicker').inner_text().lower()
        assert f'Revisión visual v{version} · {len(items)} elementos'==host.locator('.roadmap-kicker').inner_text()
        assert host.locator('.roadmap-counts').inner_text()==f"{counts['clear']} mejoras claras · {counts['partial']} parciales · {counts['unverified']} sin verificar en hardware."
        assert [e.get_attribute('href') for e in host.locator('.roadmap-view').all()]==['#'+i['view'].split('#',1)[-1] for i in items if i.get('view')]
        for c,n in counts.items(): assert host.locator(f'[data-visual-status="{c}"]').count()==n
        for i in items:
            card=host.locator('#roadmap-'+i['id']); proof=card.locator('.roadmap-proof dd'); review=assessments[i['id']]
            assert proof.all_text_contents()==[review['observed'], review['remaining']]
            assert card.locator('.roadmap-history summary').count()==1
        history=host.locator('.roadmap-history').first
        assert not history.evaluate('el=>el.open');history.locator('summary').click(); assert history.evaluate('el=>el.open')
        assert items[0]['problem'] in history.inner_text() and items[0]['implementation'] in history.inner_text()
        history.locator('summary').click()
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
        if not touch and not menu_only:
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
