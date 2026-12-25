"""Run with python3 tests/finance-interactions.py against the existing local preview.
Uses a fresh, signed-out browser and /tmp artifacts; never touches a saved user session.
"""
import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright, expect
OUT=Path('/tmp/browser/interaction-audit')
OUT.mkdir(parents=True,exist_ok=True)

async def field(dialog,label,value):
    control=dialog.locator('label').filter(has_text=label).filter(has_text=__import__('re').compile('^'+__import__('re').escape(label)+'$')).locator('xpath=ancestor::div[.//input][1]').locator('input').first
    await control.fill(value)

async def choose(dialog,index,text):
    await dialog.get_by_role('combobox').nth(index).click()
    await dialog.page.get_by_role('option',name=text,exact=True).click()

async def close(page):
    dialog=page.get_by_role('dialog').last
    await dialog.get_by_role('button',name='Close',exact=True).click()
    await dialog.wait_for(state='hidden')

async def open_practice(page,section,name):
    await expect(page.get_by_role('dialog')).to_have_count(0)
    area=page.locator('section#'+section)
    start=area.get_by_role('button',name='Try example',exact=True,include_hidden=True)
    if await start.count():
        await expect(page.get_by_role('dialog')).to_have_count(0)
        await start.click()
        await expect(area.get_by_role('button',name='Reset example',exact=True)).to_be_visible()
    print('OPEN',section,name,await area.get_by_role('button').all_text_contents(),page.url,flush=True)
    await area.get_by_role('button',name=name,exact=True).click()
    dialog=page.get_by_role('dialog').last
    await expect(dialog).to_be_visible()
    return area,dialog

async def main():
 async with async_playwright() as p:
    browser=await p.chromium.launch(headless=True)
    context=await browser.new_context(viewport={'width':1280,'height':1800})
    page=await context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    await page.goto('http://localhost:8080/guide',wait_until='networkidle')
    initial=await page.evaluate("localStorage.getItem('noventrum-store-v2')")
    area,d=await open_practice(page,'getting-started','Add account')
    await field(d,'Account name','Practice reserve')
    await field(d,'Current balance','500')
    await d.get_by_role('button',name='Add account',exact=True).click()
    await expect(area.get_by_text('Practice reserve · checking')).to_be_visible()
    await area.get_by_role('button',name='Reset example').click()
    await expect(area.get_by_text('Practice reserve · checking')).to_have_count(0)
    print('PASS practice account creation/reset')

    for name,merchant in [('Money out','Practice groceries'),('Money in','Practice salary')]:
        area,d=await open_practice(page,'transactions',name)
        await field(d,'Amount','25')
        await field(d,'Merchant / Payer',merchant)
        await field(d,'Category','Food')
        await d.get_by_role('button',name='Add transaction',exact=True).click()
        await expect(area.get_by_text(merchant,exact=True)).to_be_visible()
    print('PASS practice income/expense submissions')

    area,d=await open_practice(page,'transfers','Transfer')
    await choose(d,1,'Savings (AUD)')
    await field(d,'Amount (AUD)','100')
    await d.get_by_role('button',name='Record transfer').click()
    await expect(area.get_by_text('To Savings',exact=True)).to_be_visible()
    await expect(area.get_by_text('From Everyday',exact=True)).to_be_visible()
    print('PASS practice paired transfer')

    area,d=await open_practice(page,'forex','Forex')
    await choose(d,2,'USD')
    await field(d,'Amount (AUD)','100')
    await field(d,'Fees','2')
    await field(d,'Rate','0.65')
    await d.get_by_role('button',name='Record exchange').click()
    await expect(area.get_by_role('cell',name=__import__('re').compile(r'63\.70'))).to_be_visible()
    print('PASS practice forex net fee and both ledger sides')

    area,d=await open_practice(page,'investments','Buy / Sell')
    await choose(d,3,'Brokerage')
    await field(d,'Quantity','2')
    await page.wait_for_timeout(1200)
    # Price label contains the optional loading text.
    await d.locator('input[type=number]').nth(1).fill('40')
    await field(d,'Fees','2')
    await d.get_by_role('button',name='Record buy').click()
    await expect(area.get_by_text('BHP.AX · 10 shares',exact=False)).to_be_visible()
    print('PASS practice trade updates holdings and ledger')

    area,d=await open_practice(page,'dividends','Log dividend')
    await field(d,'Gross amount','10')
    await field(d,'Tax withheld','2')
    await choose(d,1,'Brokerage')
    await d.get_by_role('button',name='Log dividend',exact=True).click()
    await expect(area.get_by_role('cell',name='$8.00',exact=True)).to_have_count(2)
    print('PASS practice dividend net deposit')

    area=page.locator('section#charts')
    await area.get_by_role('button',name='Try example').click()
    for period in ['1M','3M','6M','1Y','5Y','MAX','Since first']:
        await area.get_by_role('button',name=period,exact=True).click()
        await expect(area.locator('.recharts-area')).to_be_visible()
    await area.get_by_role('switch',name='Show my position value').click()
    chart=area.locator('.recharts-wrapper')
    box=await chart.bounding_box()
    for fraction in [0.3,0.7]:
        await chart.click(position={'x':box['width']*fraction,'y':box['height']*0.45})
    await expect(area.get_by_role('button',name='Clear',exact=True)).to_be_visible()
    await area.get_by_role('button',name='Clear',exact=True).click()
    print('PASS all chart periods, position switch, two-point comparison/clear')

    area=page.locator('section#bulk-edit')
    await area.get_by_role('button',name='Try example').click()
    await area.get_by_role('button',name='Bulk edit',exact=True).click()
    await area.get_by_role('checkbox',name='Select all',exact=True).click()
    await area.get_by_role('button',name='Edit selected').click()
    d=page.get_by_role('dialog')
    await field(d,'Date','2026-01-01')
    await d.get_by_role('button',name='Apply to all').click()
    await expect(area.get_by_role('cell',name='2026-01-01',exact=True)).to_have_count(5)
    await area.get_by_role('checkbox',name='Select all',exact=True).click()
    page.once('dialog',lambda dialog:dialog.accept())
    await area.get_by_role('button',name='Delete',exact=True).click()
    await expect(area.locator('tbody tr')).to_have_count(0)
    await area.get_by_role('button',name='Done',exact=True).click()
    await area.get_by_role('button',name='Reset example').click()
    await expect(area.locator('tbody tr')).to_have_count(5)
    print('PASS practice bulk editing/deletion/reset')

    area,d=await open_practice(page,'assets','Value history')
    await field(d,'Value (AUD)','600')
    await d.get_by_role('button',name='Add valuation').click()
    await expect(d.get_by_role('cell',name=__import__('re').compile(r'600\.00'))).to_be_visible()
    await close(page)
    await expect(area.get_by_text('$600.00',exact=True)).to_be_visible()
    print('PASS practice asset valuation updates current value')

    area,d=await open_practice(page,'planning','Add budget')
    await field(d,'Category','Food')
    await field(d,'Monthly limit','300')
    await d.get_by_role('button',name='Add budget',exact=True).click()
    await expect(area.get_by_text('Food · monthly limit $300.00',exact=True)).to_be_visible()
    area,d=await open_practice(page,'planning','Add goal')
    await field(d,'Goal name','Practice holiday')
    await field(d,'Target amount','1000')
    await field(d,'Deadline','2027-12-31')
    await d.get_by_role('button',name='Add goal',exact=True).click()
    await expect(area.get_by_text('Practice holiday',exact=False)).to_be_visible()
    assert await page.evaluate("localStorage.getItem('noventrum-store-v2')")==initial,'Practice changed saved finances'
    print('PASS practice budgets/goals and complete storage isolation')

    for account_name in ['Everyday','Savings','Brokerage']:
        _,d=await open_practice(page,'accounts',account_name)
        await expect(d.get_by_role('heading',name=account_name,exact=True)).to_be_visible()
        await close(page)
    print('PASS all practice account ledgers')

    # Main app: actual user-input records, persisted locally in this fresh browser.
    await page.goto('http://localhost:8080/accounts',wait_until='networkidle')
    await page.get_by_role('button',name='Add account',exact=True).first.click()
    d=page.get_by_role('dialog')
    await field(d,'Account name','Audit everyday')
    await field(d,'Current balance','1000')
    await d.get_by_role('button',name='Add account',exact=True).click()
    await expect(page.get_by_text('Audit everyday',exact=True)).to_be_visible()
    await page.reload(wait_until='networkidle')
    await expect(page.get_by_text('Audit everyday',exact=True)).to_be_visible()
    search=page.get_by_role('textbox',name='Search finances')
    await search.fill('Audit everyday')
    await search.press('Enter')
    d=page.get_by_role('dialog')
    await expect(d.get_by_role('heading',name='Audit everyday')).to_be_visible()
    await d.get_by_role('button',name='Money out',exact=True).click()
    child=page.get_by_role('dialog').last
    await field(child,'Amount','25')
    await field(child,'Merchant / Payer','Audit groceries')
    await child.get_by_role('button',name='Add transaction',exact=True).click()
    await expect(d.get_by_role('cell',name='Audit groceries',exact=True)).to_be_visible()
    await d.get_by_role('button',name='Edit',exact=True).last.click()
    child=page.get_by_role('dialog').last
    await field(child,'Amount','-30')
    await child.get_by_role('button',name='Save',exact=True).click()
    await expect(d.get_by_role('cell',name=__import__('re').compile(r'-.*30\.00'))).to_be_visible()
    await close(page)
    await page.reload(wait_until='networkidle')
    search=page.get_by_role('textbox',name='Search finances')
    await search.fill('Audit groceries')
    await search.press('Enter')
    await expect(page.get_by_role('dialog').get_by_role('cell',name=__import__('re').compile(r'-.*30\.00'))).to_be_visible()
    await close(page)
    print('PASS main account creation, search, nested money out, editing and persistence')

    await page.goto('http://localhost:8080/settings',wait_until='networkidle')
    await page.get_by_role('switch',name='Budget alerts',exact=True).click()
    await page.get_by_role('switch',name='Investment updates',exact=True).click()
    await page.get_by_role('combobox').last.click()
    await page.get_by_role('option',name='Australia/Sydney',exact=True).click()
    await page.get_by_role('button',name='Save changes').click()
    await page.reload(wait_until='networkidle')
    await expect(page.get_by_role('switch',name='Budget alerts',exact=True)).not_to_be_checked()
    await expect(page.get_by_role('switch',name='Investment updates',exact=True)).not_to_be_checked()
    await expect(page.get_by_role('combobox').last).to_have_text('Australia/Sydney')
    await expect(page.get_by_role('switch',name='Weekly summary email',exact=True)).to_be_disabled()
    async with page.expect_download() as download:
        await page.get_by_role('button',name='Export all data (JSON)').click()
    path=await (await download.value).path()
    data=json.loads(Path(path).read_text())
    assert data['accounts'][0]['name']=='Audit everyday'
    assert all(key in data for key in ['properties','physicalAssets','incomeSources','recurringRules','watchlist','settings'])
    print('PASS saved preferences, timezone, complete JSON export')

    # Regression: large-transaction alerts exclude transfers and require >500.
    await page.get_by_role('button',name='Add',exact=True).click()
    await page.get_by_role('menuitem',name='Income / Expense',exact=True).click()
    d=page.get_by_role('dialog')
    await field(d,'Amount','500')
    await field(d,'Merchant / Payer','Threshold exactly 500')
    await choose(d,1,'Audit everyday')
    await d.get_by_role('button',name='Add transaction',exact=True).click()
    await expect(page.get_by_role('dialog')).to_have_count(0)
    await page.get_by_role('button',name='Notifications',exact=True).click()
    await expect(page.get_by_role('link',name='Large transaction: Threshold exactly 500',exact=False)).to_have_count(0)
    await page.keyboard.press('Escape')
    await page.get_by_role('button',name='Add',exact=True).click()
    await page.get_by_role('menuitem',name='Income / Expense',exact=True).click()
    d=page.get_by_role('dialog')
    await field(d,'Amount','501')
    await field(d,'Merchant / Payer','Threshold above 500')
    await d.get_by_role('button',name='Add transaction',exact=True).click()
    await expect(page.get_by_role('dialog')).to_have_count(0)
    await page.get_by_role('button',name='Notifications',exact=True).click()
    await expect(page.get_by_role('link',name='Large transaction: Threshold above 500',exact=False)).to_be_visible()
    await page.keyboard.press('Escape')
    await page.get_by_role('switch',name='Large transactions',exact=True).click()
    await page.get_by_role('button',name='Notifications',exact=True).click()
    await expect(page.get_by_role('link',name='Large transaction: Threshold above 500',exact=False)).to_have_count(0)
    await page.keyboard.press('Escape')
    print('PASS notification threshold and preference gating')

    for item in ['Income / Expense','Buy / Sell asset','Transfer between accounts','Forex transaction','Dividend','Account','Income source','Property','Physical asset','Budget','Goal']:
        await page.get_by_role('button',name='Add',exact=True).click()
        await page.get_by_role('menuitem',name=item,exact=True).click()
        await expect(page.get_by_role('dialog')).to_be_visible()
        await close(page)
    print('PASS all 11 global Add menu commands')

    statement=OUT/'audit-statement.csv'
    statement.write_text('date,merchant,category,amount,currency\n2026-01-02,Audit imported groceries,Food,-12.50,AUD\n')
    await page.get_by_role('button',name='Import statement',exact=True).click()
    d=page.get_by_role('dialog')
    await choose(d,0,'Generic (auto)')
    await d.locator('input[type=file]').set_input_files(str(statement))
    await choose(d,1,'Audit everyday (AUD)')
    await expect(d.get_by_text('Audit imported groceries',exact=True)).to_be_visible()
    await d.get_by_role('button',name='Import entries',exact=True).click()
    await expect(page.get_by_role('dialog')).to_have_count(0)
    await page.goto('http://localhost:8080/transactions',wait_until='networkidle')
    await expect(page.get_by_role('cell',name='Audit imported groceries',exact=True)).to_be_visible()
    print('PASS actual CSV import into account ledger')

    # Update existing must retain the original ID and not add another row.
    before=await page.evaluate("JSON.parse(localStorage.getItem('noventrum-store-v2')).state.transactions.find(t=>t.merchant==='Audit imported groceries').id")
    await page.goto('http://localhost:8080/settings',wait_until='networkidle')
    await page.get_by_role('button',name='Import statement',exact=True).click()
    d=page.get_by_role('dialog')
    await d.locator('input[type=file]').set_input_files(str(statement))
    await choose(d,1,'Audit everyday (AUD)')
    await expect(d.get_by_text('Possible duplicate:',exact=False)).to_be_visible()
    await choose(d,2,'Update existing')
    await d.get_by_role('button',name='Import entries',exact=True).click()
    await expect(page.get_by_role('dialog')).to_have_count(0)
    imported=await page.evaluate("JSON.parse(localStorage.getItem('noventrum-store-v2')).state.transactions.filter(t=>t.merchant==='Audit imported groceries').map(t=>t.id)")
    assert imported==[before], 'Update existing added a duplicate or replaced its ID'
    print('PASS duplicate Update existing retains one original entry')

    for route,command,fields,submit,result in [
        ('/property','Add property',[('Nickname','Audit home'),('Purchase price','500000')],'Add property','Audit home'),
        ('/other-assets','Add asset',[('Name','Audit bicycle'),('Purchase price','800')],'Add asset','Audit bicycle'),
        ('/budget','Add budget',[('Category','Audit food'),('Monthly limit','300')],'Add budget','Audit food'),
        ('/goals','Add goal',[('Goal name','Audit holiday'),('Target amount','1000'),('Deadline','2027-12-31')],'Add goal','Audit holiday'),
    ]:
        await page.goto('http://localhost:8080'+route,wait_until='networkidle')
        await page.get_by_role('button',name=command,exact=True).first.click()
        d=page.get_by_role('dialog')
        for label,value in fields: await field(d,label,value)
        await d.get_by_role('button',name=submit,exact=True).click()
        await expect(page.get_by_role('dialog')).to_have_count(0)
        await expect(page.get_by_text(result,exact=True)).to_be_visible()
        await page.reload(wait_until='networkidle')
        await expect(page.get_by_text(result,exact=True)).to_be_visible()
    print('PASS main property, physical asset, budget and goal creation/persistence')

    await page.goto('http://localhost:8080/',wait_until='networkidle')
    await page.get_by_role('button',name='Add chart',exact=True).click()
    d=page.get_by_role('dialog')
    await choose(d,1,'Since first activity')
    await d.get_by_role('button',name='Add to dashboard',exact=True).click()
    await expect(page.get_by_role('button',name='Remove chart')).to_be_visible()
    await page.reload(wait_until='networkidle')
    await expect(page.get_by_role('button',name='Remove chart')).to_be_visible()
    await page.get_by_role('button',name='Remove chart').click()
    await expect(page.get_by_role('button',name='Remove chart')).to_have_count(0)
    print('PASS custom dashboard chart add/persist/remove')

    for route in ['/','/net-worth','/income','/expenses','/transactions','/investments','/portfolio','/dividends','/property','/other-assets','/watchlist','/budget','/goals','/reports','/guide']:
        await page.goto('http://localhost:8080'+route,wait_until='networkidle')
        assert await page.locator('h1').count(),route
        assert await page.locator('meta[property="og:title"]').count(),route
        assert await page.locator('meta[property="og:description"]').count(),route
    await page.get_by_role('button',name='Open Noventrum menu').click()
    await page.mouse.move(1000,1000)
    await expect(page.get_by_role('menu')).to_be_visible()
    await page.get_by_role('menuitem',name='Guide',exact=True).click()
    await page.get_by_role('button',name='Toggle theme').click()
    assert 'dark' in await page.locator('html').get_attribute('class')
    await page.get_by_role('button',name='Toggle theme').click()
    await page.get_by_role('button',name='Notifications',exact=True).click()
    await expect(page.get_by_role('menu')).to_be_visible()
    await page.keyboard.press('Escape')
    print('PASS all page routes, metadata, brand menu, theme, notifications')

    await page.set_viewport_size({'width':628,'height':551})
    area,d=await open_practice(page,'transactions','Money out')
    box=await d.bounding_box()
    assert box['y']>=0 and box['y']+box['height']<=551
    await field(d,'Amount','25')
    await field(d,'Merchant / Payer','Short screen payment')
    await d.get_by_role('button',name='Add transaction',exact=True).click()
    await expect(area.get_by_text('Short screen payment',exact=True)).to_be_visible()
    await expect(page.get_by_role('dialog')).to_have_count(0)
    await page.screenshot(path=str(OUT/'mobile-success.png'))
    await page.get_by_role('button',name='Open menu',exact=True).click()
    await page.get_by_role('link',name='Accounts',exact=True).click()
    await expect(page.get_by_role('heading',name='Accounts',exact=True)).to_be_visible()
    print('PASS short-screen submission and mobile navigation')
    assert not errors,errors
    print('PASS no browser runtime errors')
    await browser.close()
asyncio.run(main())
