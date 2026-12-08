import asyncio, json, math, sys
sys.path.insert(0,'/home/claude/tests')
from playwright.async_api import async_playwright
from test_cat import pose
URL="http://127.0.0.1:8766/little-ferry/index.html#test"
W,H=393,852
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":W,"height":H}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    await pg.goto(URL)
    async def setp(**k): await pg.evaluate("p=>window.__fake=p", pose(**k))
    await setp(); await pg.click("#startBtn"); await pg.wait_for_timeout(5200)
    print("phase", await pg.evaluate("__ferry.phase"))
    async def paddle(sec, dx=0.0, dy=0.0):
      t=0
      while t<sec:
        ph=t*2*math.pi; await setp(lw=(0.68+dx,0.62+0.13*math.sin(ph)+dy), rw=(0.32+dx,0.62+0.13*math.sin(ph+math.pi)+dy), dx=dx, dy=dy)
        await pg.wait_for_timeout(50); t+=0.05
    # steering by leaning: dx negative in lm space = screen right
    await paddle(1.5, dx=-0.05); print("lean right -> x", round(await pg.evaluate("__ferry.x"),2))
    await paddle(1.5, dx=0.05); print("lean left -> x", round(await pg.evaluate("__ferry.x"),2))
    await paddle(1.0, dx=0.0); print("center -> x", round(await pg.evaluate("__ferry.x"),2))
    s0=await pg.evaluate("__ferry.s"); await paddle(3); print("paddle speed", round((await pg.evaluate("__ferry.s")-s0)/3,1))
    # willow route
    await pg.evaluate("__ferry.jump(330)"); await paddle(2.5, dx=-0.06); print("route", await pg.evaluate("__ferry.route"))
    await pg.evaluate("__ferry.jump(400)")
    # approach bridge 1: briefly bend knees (nose drops 0.06 normalized ~ 0.3 sw) then stand up again
    await pg.evaluate("__ferry.jump(420)"); await paddle(1.0, dx=-0.06)
    await pg.screenshot(path="/home/claude/tests/g_bridge_before.png")
    await paddle(0.8, dx=-0.06, dy=0.05); print("locked after brief bend", await pg.evaluate("__ferry.locked"), "canopy", round(await pg.evaluate("__ferry.canopyLow"),2))
    await paddle(0.5, dx=-0.06); await pg.screenshot(path="/home/claude/tests/g_bridge_locked.png")
    while await pg.evaluate("__ferry.s") < 590: await paddle(0.5, dx=-0.06)
    # bridge 2: stand tall
    await pg.evaluate("__ferry.jump(700)")
    while await pg.evaluate("__ferry.s") < 840: await paddle(0.5, dx=-0.06)
    st=await pg.evaluate("__ferry.st"); print("lowDetected", st["lowDetected"], "(expect 1)")
    # letter event: hand reaches the letter
    await setp(); await pg.evaluate("__ferry.jump(1135)"); await pg.wait_for_timeout(1500)
    e=await pg.evaluate("__ferry.ev && ({type:__ferry.ev.type, it:__ferry.ev.items[0]})"); print("event", e and e["type"])
    await pg.wait_for_timeout(1500); e=await pg.evaluate("({...__ferry.ev.items[0]})")
    await pg.screenshot(path="/home/claude/tests/g_letter_event.png")
    hx=1-e["x"]/W; hy=e["y"]/H; await setp(lw=(hx,hy), rw=(0.32,0.7)); await pg.wait_for_timeout(500)
    print("letterState", await pg.evaluate("__ferry.letterState"), "phase", await pg.evaluate("__ferry.phase"))
    await pg.screenshot(path="/home/claude/tests/g_letter_read.png")
    await pg.click("#letterBtn"); await pg.wait_for_timeout(1800); print("after close phase", await pg.evaluate("__ferry.phase"), "ev", await pg.evaluate("!!__ferry.ev"))
    await setp()
    await pg.evaluate("__ferry.jump(1495)"); await pg.wait_for_timeout(10000); print("end phase", await pg.evaluate("__ferry.phase"))
    await pg.screenshot(path="/home/claude/tests/g_end.png", full_page=True)
    # second run: open route + leaves + missed letter -> duck delivers
    await pg.click("#againBtn"); await pg.click('[data-p="moss"]'); await setp(); await pg.click("#startBtn"); await pg.wait_for_timeout(5200)
    await pg.evaluate("__ferry.jump(330)"); await paddle(2.5, dx=0.06); print("route2", await pg.evaluate("__ferry.route"))
    await pg.evaluate("__ferry.jump(625)"); await paddle(1.2, dx=0.06)
    e=await pg.evaluate("__ferry.ev && __ferry.ev.type"); print("event2", e)
    await pg.wait_for_timeout(1200); its=await pg.evaluate("__ferry.ev.items.map(i=>({x:i.x,y:i.y}))")
    await pg.screenshot(path="/home/claude/tests/g_leaves.png")
    for it in its:
      await setp(lw=(1-it["x"]/W+0.02, it["y"]/H)); await pg.wait_for_timeout(120); await setp(lw=(1-it["x"]/W-0.03, it["y"]/H)); await pg.wait_for_timeout(250)
    st=await pg.evaluate("__ferry.st"); print("leaves pushed", st["leavesPushed"], "snail", st["snail"])
    await pg.wait_for_timeout(1500); print("ev cleared", not await pg.evaluate("!!__ferry.ev"))
    await setp(); await pg.evaluate("__ferry.jump(1135)"); await pg.wait_for_timeout(17000)
    print("letter after ignore", await pg.evaluate("__ferry.letterState"))
    await pg.evaluate("__ferry.jump(1495)"); await pg.wait_for_timeout(9500)
    print("dock phase", await pg.evaluate("__ferry.phase"), "letter", await pg.evaluate("__ferry.letterState"))
    await pg.screenshot(path="/home/claude/tests/g_duck.png")
    await pg.click("#letterBtn"); await pg.wait_for_timeout(1000); print("final phase", await pg.evaluate("__ferry.phase"))
    # preview touch steering + touching events
    await pg.click("#againBtn"); await pg.click("#previewBtn"); await pg.wait_for_timeout(3600)
    for i in range(6): await pg.mouse.click(330, 500); await pg.wait_for_timeout(150)
    print("preview steer right x", round(await pg.evaluate("__ferry.x"),2))
    print("errors", errs); await b.close()
asyncio.run(main())
