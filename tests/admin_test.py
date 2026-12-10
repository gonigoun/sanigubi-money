# 관리자 신청 → 승인 → 해제 검사 (시험 모드). ?as= 로 다른 사람인 척 로그인
import re, sys
from playwright.sync_api import sync_playwright
BASE='http://localhost:8765/'; OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
NEW='newtreasurer@naver.com'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    pg.route(re.compile(r'fonts\.'),lambda r:r.abort())
    # 주인: 처음 자료
    pg.goto(BASE+'?mock#admin'); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.click('#login'); pg.click('#seed'); pg.wait_for_selector('.mlist li >> text=10월', timeout=20000)
    pg.wait_for_selector('#people >> text=새 신청이 없어요'); print('주인 화면: 관리자 관리 칸 보임')
    pg.click('#logout'); pg.wait_for_selector('#login')
    # 새 총무: 로그인 → 신청
    pg.goto(BASE+f'?mock&as={NEW}#admin'); pg.wait_for_selector('#login'); pg.click('#login')
    pg.wait_for_selector('#sendReq'); print('새 총무 첫 화면:', pg.inner_text('.panel h2'))
    pg.fill('#reqName',''); pg.click('#sendReq'); pg.wait_for_selector('text=이름이나 닉네임')  # 빈 이름 막힘
    pg.fill('#reqName','새총무 홍길동'); pg.click('#sendReq'); pg.wait_for_selector('#cancelReq')
    print('신청 후:', pg.inner_text('.panel h2')); pg.screenshot(path=f'{OUT}/a1-requested.png')
    assert pg.locator('#people').count()==0
    pg.click('#logout'); pg.wait_for_selector('#login')
    # 주인: 승인
    pg.goto(BASE+'?mock#admin'); pg.click('#login'); pg.wait_for_selector('[data-approve]')
    print('주인이 보는 신청:', pg.locator('#people .mlist').first.inner_text().replace('\n',' '))
    pg.screenshot(path=f'{OUT}/a2-owner-sees.png', full_page=True)
    pg.click('[data-approve]'); pg.wait_for_selector('[data-revoke]'); print('승인 후 관리자 목록:', pg.locator('#people .mlist').nth(1).inner_text().replace('\n',' | '))
    pg.locator('#people').screenshot(path=f'{OUT}/a3-approved.png')
    pg.click('#logout'); pg.wait_for_selector('#login')
    # 새 총무: 관리 화면 열림, 관리자 관리 칸 없음
    pg.goto(BASE+f'?mock&as={NEW}#admin'); pg.click('#login'); pg.wait_for_selector('#xlsx')
    print('새 총무 로그인:', pg.inner_text('.adminbar .who'), '| 관리자 관리 칸:', pg.locator('#people').count())
    pg.goto(BASE+f'?mock&as={NEW}#admin/2026-10'); pg.wait_for_selector('#statusBtn'); print('새 총무 편집 화면 열림')
    pg.goto(BASE+f'?mock&as={NEW}#admin'); pg.wait_for_selector('#logout'); pg.click('#logout'); pg.wait_for_selector('#login')
    # 주인: 해제
    pg.goto(BASE+'?mock#admin'); pg.click('#login'); pg.wait_for_selector('[data-revoke]'); pg.click('[data-revoke]'); pg.wait_for_selector('#people >> text=새 신청이 없어요')
    print('해제 후 해제 버튼 수:', pg.locator('[data-revoke]').count())
    pg.click('#logout'); pg.wait_for_selector('#login')
    pg.goto(BASE+f'?mock&as={NEW}#admin'); pg.click('#login'); pg.wait_for_selector('#sendReq'); print('해제된 새 총무:', pg.inner_text('.panel h2'))
    print('오류:', errs); b.close()
