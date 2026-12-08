import asyncio, sys
sys.path.insert(0,'/home/claude/tests')
from test_cat import pose
from playwright.async_api import async_playwright
URL="http://127.0.0.1:8766/morning-delivery/index.html#test"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":393,"height":852},device_scale_factor=2)
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.screenshot(path="/home/claude/tests/md0.png")
        await pg.evaluate("p=>window.__fake=p",pose())
        await pg.click("#startBtn"); await pg.wait_for_timeout(500)
        print("step",await pg.evaluate("__md.step"))
        await pg.evaluate("__md.next()")  # skip talk
        print("step",await pg.evaluate("__md.step")); await pg.wait_for_timeout(300); await pg.screenshot(path="/home/claude/tests/md1.png")
        # arm raise lamps
        for i in range(3):
            await pg.evaluate("p=>window.__fake=p",pose(lw=(0.6,0.2),rw=(0.4,0.2))); await pg.wait_for_timeout(250)
            await pg.evaluate("p=>window.__fake=p",pose()); await pg.wait_for_timeout(250)
        print("lamps",await pg.evaluate("__md.si"))
        await pg.evaluate("__md.next()"); await pg.wait_for_timeout(300)
        print("step",await pg.evaluate("__md.step")); await pg.screenshot(path="/home/claude/tests/md_card.png")
        await pg.click("text=看懂了"); await pg.wait_for_timeout(1600)
        print("lift mode",await pg.evaluate("__md.lift.mode"))
        for i in range(8):
            await pg.evaluate("p=>window.__fake=p",pose(dy=0.035)); await pg.wait_for_timeout(450)
            await pg.evaluate("p=>window.__fake=p",pose()); await pg.wait_for_timeout(450)
            if i==3: await pg.screenshot(path="/home/claude/tests/md2.png")
        await pg.wait_for_timeout(1200)
        print("cycles",await pg.evaluate("__md.lift.cycles"),"modal",await pg.is_visible("#modal"))
        await pg.screenshot(path="/home/claude/tests/md3.png")
        await pg.click("#modal .btn >> nth=0")
        print("step",await pg.evaluate("__md.step"),await pg.evaluate("__md.st.squat"))
        # teapot reach during rest
        await pg.wait_for_timeout(500)
        odd=await pg.evaluate("(()=>{const s=document.querySelector('#restN');return 1})()")
        side=await pg.evaluate("__md && 0")
        await pg.screenshot(path="/home/claude/tests/md4.png")
        # touch both sides at shoulder height
        await pg.evaluate("p=>window.__fake=p",pose(lw=(0.68,0.5),rw=(0.32,0.5))); await pg.wait_for_timeout(600)
        print("odd",await pg.evaluate("__md.st.oddFound"))
        await pg.evaluate("p=>window.__fake=p",pose())
        await pg.click("text=歇好了，开始下一组"); await pg.wait_for_timeout(1500)
        # switch to voice mode for set 2
        await pg.click("text=改用声音带节奏"); await pg.evaluate("__md.skipTime(30)"); await pg.wait_for_timeout(1500)
        print("modal",await pg.is_visible("#modal"))
        await pg.click("text=没数，只记完成了一组")
        print("step",await pg.evaluate("__md.step"))
        await pg.click("text=很轻松"); print("step",await pg.evaluate("__md.step"))
        await pg.wait_for_timeout(1500); await pg.screenshot(path="/home/claude/tests/md_card2.png"); await pg.click("text=看懂了"); await pg.wait_for_timeout(300)
        await pg.click("text=准备好了"); await pg.wait_for_timeout(300)
        await pg.evaluate("__md.skipTime(5)"); await pg.wait_for_timeout(300); await pg.screenshot(path="/home/claude/tests/md5.png")
        await pg.evaluate("__md.skipTime(30)"); await pg.wait_for_timeout(1700)
        await pg.click("#modal .btn >> nth=0"); await pg.wait_for_timeout(1500)
        print("step",await pg.evaluate("__md.step"),await pg.evaluate("__md.st.push"))
        await pg.click("text=今天就到这"); print("step",await pg.evaluate("__md.step"))
        await pg.click("text=适中，还能再做两三个"); print("step",await pg.evaluate("__md.step"))
        await pg.click("text=做一下"); print("step",await pg.evaluate("__md.step"))
        await pg.evaluate("__md.next()"); await pg.wait_for_timeout(300); await pg.evaluate("__md.skipTime(30)"); await pg.wait_for_timeout(400); await pg.screenshot(path="/home/claude/tests/md_cool.png"); await pg.evaluate("__md.next()")
        await pg.wait_for_timeout(500); await pg.screenshot(path="/home/claude/tests/md6.png",full_page=True)
        print(await pg.inner_text("#endScreen"))
        print("ERRS",errs); await b.close()
asyncio.run(main())
